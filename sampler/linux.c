#include <SDL.h>
#include <stdatomic.h>
#include <webkit2/webkit2.h>
#include "mixer.h"
#include "desktop.h"

static SDL_AudioDeviceID device;
static _Atomic float position;
static guint refresh_id, pause_id;
static gboolean updating;

static void mix(void *data, Uint8 *buffer, int bytes) {
    (void)data;
    render((float *)buffer, bytes / sizeof(float));
    position = phase();
}

static void updated(GObject *source, GAsyncResult *result, gpointer data) {
    (void)data;
    JSCValue *value = webkit_web_view_evaluate_javascript_finish(WEBKIT_WEB_VIEW(source), result, NULL);
    g_clear_object(&value);
    updating = FALSE;
}

static gboolean refresh(gpointer data) {
    if (updating) return G_SOURCE_CONTINUE;
    char number[G_ASCII_DTOSTR_BUF_SIZE];
    g_ascii_dtostr(number, sizeof number, position);
    g_autofree char *call = g_strdup_printf("displayPhase(%s)", number);
    updating = TRUE;
    webkit_web_view_evaluate_javascript(data, call, -1, NULL, NULL, NULL, updated, NULL);
    return G_SOURCE_CONTINUE;
}

static gboolean pause_audio(gpointer data) {
    SDL_PauseAudioDevice(device, 1);
    g_clear_handle_id(&refresh_id, g_source_remove);
    pause_id = 0;
    refresh(data);
    return G_SOURCE_REMOVE;
}

static int number(JSCValue *state, const char *key) {
    g_autoptr(JSCValue) value = jsc_value_object_get_property(state, key);
    return jsc_value_to_int32(value);
}

static void on_controls(WebKitUserContentManager *manager, WebKitJavascriptResult *result,
                        gpointer data) {
    (void)manager;
    JSCValue *state = webkit_javascript_result_get_js_value(result);
    if (!jsc_value_is_object(state)) return;
    int playing = number(state, "playing");
    int speed = number(state, "speed");
    int volume = number(state, "volume");
    int pad = jsc_value_object_has_property(state, "pad") ? number(state, "pad") : -1;
    if (speed < 70 || speed > 170 || volume < 0 || volume > 100) return;

    if (!device) {
        if (!playing) return;
        SDL_AudioSpec desired = {.freq = 44100, .format = AUDIO_F32SYS, .channels = 1,
                                 .samples = 256, .callback = mix};
        SDL_AudioSpec obtained;
        device = SDL_OpenAudioDevice(NULL, 0, &desired, &obtained, SDL_AUDIO_ALLOW_FREQUENCY_CHANGE);
        if (!device) {
            g_warning("Audio device: %s", SDL_GetError());
            webkit_web_view_evaluate_javascript(data, "audioError('SDL')", -1, NULL, NULL,
                                                NULL, NULL, NULL);
            return;
        }
        init(obtained.freq);
    }

    SDL_LockAudioDevice(device);
    controls(playing, speed, volume);
    if (pad == 0 || pad == 1) trigger(pad);
    SDL_UnlockAudioDevice(device);

    if (playing) {
        g_clear_handle_id(&pause_id, g_source_remove);
        if (!refresh_id) {
            SDL_PauseAudioDevice(device, 0);
            refresh_id = g_timeout_add(16, refresh, data);
        }
    } else if (refresh_id && !pause_id) {
        // Let the mixer's release envelope finish before suspending SDL.
        pause_id = g_timeout_add(120, pause_audio, data);
    }
}

int main(int argc, char **argv) {
    gtk_init(&argc, &argv);
    if (SDL_Init(SDL_INIT_AUDIO) != 0) {
        g_printerr("Audio initialization failed: %s\n", SDL_GetError());
        return 1;
    }
    GtkWidget *window = gtk_window_new(GTK_WINDOW_TOPLEVEL);
    gtk_window_set_title(GTK_WINDOW(window), "Yeah! Wooh!");
    gtk_window_set_default_size(GTK_WINDOW(window), 850, 760);
    gtk_window_set_icon_name(GTK_WINDOW(window), "yeah-wooh");
    gtk_widget_set_size_request(window, 370, 560);
    g_signal_connect(window, "destroy", G_CALLBACK(gtk_main_quit), NULL);

    WebKitWebView *view = WEBKIT_WEB_VIEW(webkit_web_view_new());
    WebKitUserContentManager *manager = webkit_web_view_get_user_content_manager(view);
    g_signal_connect(manager, "script-message-received::audio", G_CALLBACK(on_controls), view);
    webkit_user_content_manager_register_script_message_handler(manager, "audio");
    gtk_container_add(GTK_CONTAINER(window), GTK_WIDGET(view));
    webkit_web_view_load_html(view, desktop_html, NULL);
    gtk_widget_show_all(window);
    gtk_widget_grab_focus(GTK_WIDGET(view));
    gtk_main();

    if (device) SDL_CloseAudioDevice(device);
    SDL_Quit();
    return 0;
}
