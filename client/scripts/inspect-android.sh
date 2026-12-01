#!/usr/bin/env sh
# client/scripts/inspect-android.sh: expose the running app's WebView to chrome://inspect on localhost:9222
set -e

APP_ID="dev.jovanni0.sanctum"
PID=$(adb shell pidof "$APP_ID" | tr -d '\r')

if [ -z "$PID" ]; then
    echo "$APP_ID is not running on the device" >&2
    exit 1
fi

adb forward --remove-all
adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID"

echo "Forwarded the WebView of $APP_ID (pid $PID) to localhost:9222"