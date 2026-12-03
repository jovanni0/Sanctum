package dev.jovanni0.sanctum.feedback;

import android.os.Build;
import android.view.HapticFeedbackConstants;
import android.view.SoundEffectConstants;
import android.webkit.WebView;

import androidx.annotation.Nullable;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;



@CapacitorPlugin(name = "Feedback")
public class FeedbackPlugin extends Plugin
{
    /**
     *  Performs a system haptic. Respects the user's "Touch feedback" setting.
     */
    @PluginMethod
    public void haptic(PluginCall call)
    {
        Integer constant = hapticConstant(call.getString("type", "key"));

        if (constant == null)
        {
            call.reject("Unknown haptic type: " + call.getString("type"));
            return;
        }

        getActivity().runOnUiThread(() ->
        {
            WebView view = getBridge().getWebView();
            view.setHapticFeedbackEnabled(true);

            boolean performed = view.performHapticFeedback(constant);
            call.resolve(new JSObject().put("performed", performed));
        });
    }


    /**
     *  Plays the system click sound. Respects the user's "Touch sounds" setting.
     */
    @PluginMethod
    public void click(PluginCall call)
    {
        getActivity().runOnUiThread(() ->
        {
            WebView view = getBridge().getWebView();
            view.setSoundEffectsEnabled(true);
            view.playSoundEffect(SoundEffectConstants.CLICK);

            call.resolve();
        });
    }


    @Nullable
    private Integer hapticConstant(String type)
    {
        int api = Build.VERSION.SDK_INT;

        switch (type)
        {
            case "key":     return HapticFeedbackConstants.VIRTUAL_KEY;
            case "tick":    return HapticFeedbackConstants.CLOCK_TICK;
            case "segment": return api >= 34 ? HapticFeedbackConstants.SEGMENT_FREQUENT_TICK : HapticFeedbackConstants.CLOCK_TICK;
            case "confirm": return api >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.VIRTUAL_KEY;
            case "reject":  return api >= 30 ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS;
            default:        return null;
        }
    }
}