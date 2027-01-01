mkdir -p smoke
P=io.github.methasitp.mood
python3 -m pip -q install pillow
shot() { echo "STEP $1 top=$(adb shell dumpsys activity activities | grep -m1 topResumedActivity)"; adb exec-out screencap -p > /tmp/s.png; python3 -c "from PIL import Image;i=Image.open('/tmp/s.png').convert('RGB');i.thumbnail((400,900));i.save('smoke/$1.png')" 2>/dev/null || echo "no picture (secure screen)"; }
open() { adb shell am start -W -n $P/.MainActivity >/dev/null; }
adb root; sleep 3
adb shell locksettings set-pin 1111
adb install mood.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
open; sleep 15; shot 1-prompt
adb shell input text 1111; adb shell input keyevent 66; sleep 5; shot 2-open
adb shell input keyevent 3; sleep 8; open; sleep 4; shot 3-short-trip
adb shell input keyevent 3; sleep 45; open; sleep 5; shot 4-relock
adb shell input keyevent 4; sleep 3; shot 5-cancelled
adb shell input keyevent 3; adb shell settings put global auto_time 0; adb shell date 010112292027.55; sleep 15
echo "NOTIFICATION"; adb shell dumpsys notification --noredact | grep -A25 "pkg=$P" | grep -E "android.title|android.text=|channel=" | head
adb shell cmd statusbar expand-notifications; sleep 3; shot 6-notification
