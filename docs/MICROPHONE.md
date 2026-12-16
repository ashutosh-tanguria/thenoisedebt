# Verify the physical microphone

Open [NOISE DEBT](http://127.0.0.1:5174/) in Chromium or Firefox. Use headphones if the speakers are feeding back into your input.

1. Choose **Set up microphone** on the title screen, then **Calibrate microphone**. Allow microphone access. Under **Microphone**, pick the hardware you want to use. Selecting a different device starts a fresh calibration.
2. Remain quiet for room tone. When prompted, speak naturally for two seconds. Once you see **Calibrated**, speak and watch the meter and acoustic preview. Try a softer voice, your usual voice and a slightly stronger voice. Stop speaking and check that the meter falls and the preview rearms after cooldown.
3. Choose **Use microphone**. Select **Field Training → Collector → Enter library**. Wait for **Hunt in progress**, then speak with your hands off the keyboard. Check the meter, scan radius and cyan sweep. Keep speaking through a cooldown to check that there is one scan. Go quiet, wait for **READY**, then speak again.
4. Return to the title via game settings. This releases the hardware. Set up the microphone again and choose **Field Training → Debtor → Enter library**. At the Returns scanner, speak with **Charge** released and check that only debt rises. Hold **Space** or tap **Charge**, then speak and check that the station progress also rises. Stop speaking and check that progress stops while the bill countdown continues.
5. Open **Private Rooms** with a second person. Each player can calibrate independently through lobby settings. Repeat both roles and have the Collector listen for a nearby Debtor’s ambient contact. Test a tab switch and a temporary network interruption. The microphone should resume with fresh samples when you return. Changing devices requires a new calibration.

**Button Mode** is available through **Use button input**. It uses Q (or your bound key) and the touch Noise control. Stopping or losing the microphone leaves Microphone Mode selected. It needs a new calibration or an explicit switch to Button Mode.

## If a stage fails

| What you see | What to check |
|---|---|
| Browser permission denied or blocked | In the address bar’s site permissions, allow microphone access. Reload if the browser requests it, then calibrate again. |
| No device listed or flat input | In Ubuntu **Settings → Sound → Input**, select your microphone and check its input meter and mute. Back in the game, select the matching device. An attached Bluetooth headset can be the system default even when the built-in mic is the one you intend to use. |
| Audio paused or samples stall | Open game settings and choose **Resume microphone** if offered. Bring the game into the foreground. Check hardware mute and site permission, then recalibrate if needed. |
| Calibration cannot find a usable range | Keep quiet for the first prompt and speak normally for the second. Select a different input if the meter stays flat. Adjust sensitivity after a successful calibration if ordinary speech consistently falls short or nearby room noise triggers it. |
| Meter moves but Collector does not scan | Check that the hunt has started and the sonar says **READY**. The line on the meter is the activation threshold. Speak long enough to clear the 0.2-second windup. After a pulse, go quiet and allow the 1.5-second cooldown to finish. The orbital exterior blocks sonar. |
| Meter and debt rise but machine stays idle | Play Classic Escape. Get within reach and line of sight of a valid machine or powered exit and hold **Charge** while speaking. Look for the interaction prompt next to the debt meter. |
| Localhost works but LAN/mobiles do not | Use a trusted HTTPS origin and WSS for rooms accessed from another device. Plain HTTP to a LAN IP generally lacks the secure context needed for capture. On a phone, `localhost` refers to that phone. |

Expand **Microphone diagnostics** in Settings to check permission, secure context, selected track, actual browser-reported processing settings, sample count and time, RMS, relative level, and sonar state. Gameplay is paused or input is neutral while Settings is open. The standalone preview uses the same windup, cooldown, rearming and sound propagation rules on a small test grid.

The volume processing stays on the client. The room receives the same integer level field as Button Mode. Replays and vertical exports use game data and canvas frames. [Web Audio](https://www.w3.org/TR/webaudio/) · [Media Capture and Streams](https://www.w3.org/TR/mediacapture-streams/)
