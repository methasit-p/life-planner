mkdir -p smoke
P=io.github.methasitp.mood
shot() { adb exec-out screencap -p > /tmp/s.png; python3 -m pip -q install pillow >/dev/null 2>&1; python3 -c "from PIL import Image;i=Image.open('/tmp/s.png').convert('RGB');i.thumbnail((400,900));i.save('smoke/$1.png')"; }
adb shell locksettings set-pin 1111
adb install mood.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 15; shot 1-prompt
adb shell input text 1111; adb shell input keyevent 66; sleep 5; shot 2-open
echo "ALARMS"; adb shell dumpsys alarm | grep -c "$P"; adb shell dumpsys alarm | grep -A3 "RTC_WAKEUP.*$P" | head -12
adb shell input keyevent 3; sleep 35; adb shell am start -W -n $P/.MainActivity; sleep 5; shot 3-relock
adb shell input keyevent 4; sleep 3; shot 4-cancelled
echo "LOG"; adb logcat -d | grep -E "Capacitor|AndroidRuntime|chromium" | grep -iE "error|fatal|exception|console" | head -30
