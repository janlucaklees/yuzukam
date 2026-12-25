# Testcases

What Yuzukam does today, as cases a test can check. Every case has one test with the same id in
`e2e/specs/`. **S** marks a smoke test. How to run them: [README](../README.md#tests).

Unless a case says otherwise:

- Every device is a browser of its own, with its own storage, connected to the real server from the
  production image. No other device is connected.
- Each device has three cameras (`fake_device_0` to `fake_device_2`) with a moving picture and three
  microphones (`Fake Default Audio Input`, `Fake Audio Input 1`, `Fake Audio Input 2`) that beep about
  once a second. Using them is permitted. The second camera is a depth camera, which the browser shows
  but does not send, so a case that watches after a change of camera uses the third.
- "Open a camera" means: open the app on a device set to camera, confirm the proposed camera and
  microphone, wait for its own picture. "Open a monitor" means: open the app on a device set to
  monitor.
- "Shows the picture" means: frames arrive, they are not black, and they change.
- The app must not throw an uncaught error in any browser case.

## Watching

| Id    | Given                                                    | Steps                                                    | Expected                                                                                                                                      |
| ----- | -------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| W-1 S | camera "Nursery" open                                    | open monitor "Kitchen"                                   | the monitor shows the picture and receives sound, over one live video and one live audio track; both sides show the connection as established |
| W-2   | no camera                                                | open monitor "Kitchen", then camera "Nursery"            | first the message that no camera is there, with the hint to open the page on another device; then the picture, and the message is gone        |
| W-3   | cameras "Nursery" and "Playroom" open                    | open monitors "Kitchen" and "Office"                     | each monitor shows the picture of both cameras and nothing else; each camera lists both monitors and nothing else                             |
| W-4   | camera "Nursery", monitors "Kitchen" and "Office" open   | close "Kitchen"                                          | the camera no longer lists "Kitchen", still lists "Office"; "Office" still shows the picture                                                  |
| W-5   | camera "Nursery" and monitor "Kitchen" open              | close the camera's page; open it again                   | after closing, the monitor shows no camera and the message; after opening, the picture is back, once, without touching the monitor            |
| W-6   | camera "Nursery" and monitor "Kitchen" open              | reload the camera's page                                 | the monitor replaces the old screen and shows the picture; the camera lists the monitor                                                       |
| W-7   | cameras "Nursery", "Playroom" and monitor "Kitchen" open | close "Nursery"                                          | "Nursery" disappears from the monitor; "Playroom" still shows the picture                                                                     |
| W-8   | camera with a battery at 50 %, charging; monitor open    | stop charging and set the battery to 100 %, then to 10 % | the monitor shows first the charging symbol, then the plain one with a full bar, then a bar of a tenth of that width                          |

## Device name

| Id  | Given                                       | Steps                                                    | Expected                                                                        |
| --- | ------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------- |
| N-1 | —                                           | open camera "Nursery" and monitor "Kitchen"              | the monitor labels the picture "Nursery"; the camera says "Kitchen is watching" |
| N-2 | camera "Nursery" and monitor "Kitchen" open | type "Yuzu-chan 🍋" as the name in the camera's settings | the monitor shows the new name without a reload, and still the picture          |
| N-3 | camera "Nursery" and monitor "Kitchen" open | type "Papa" as the name in the monitor's settings        | the camera says "Papa is watching" without a reload                             |

## First start

"A new device" has never opened the app: nothing is stored. The app shows it the choice between "Watch"
and "Send". The devices of all other cases have a stored mode, and get to their mode without the choice.

| Id    | Given                                                               | Steps                                                                            | Expected                                                                                                                                                                                        |
| ----- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-1 S | camera "Nursery", monitor "Kitchen" and a client of the server open | open a new device; open monitor "Bedroom"; press "Send" on the new device        | before the press: all others know "Bedroom" but not the new device, and the app has not asked the browser for camera or microphone; after it: the server announces the device, and the app asks |
| F-2 S | camera "Nursery" open                                               | open a new device; press "Watch"                                                 | the choice closes, the device shows the picture of "Nursery" and is listed there                                                                                                                |
| F-3   | monitor "Kitchen" open                                              | open a new device; press "Send"; confirm camera and microphone                   | the choice closes, "Kitchen" shows the picture of the device                                                                                                                                    |
| F-4   | a new device whose browser denies camera and microphone             | open the app; press "Send"                                                       | first the choice, without a message about permissions; after the press the message of P-1                                                                                                       |
| F-5   | a new device                                                        | press "Watch"; close the page; open it again                                     | the device is a monitor at once, the choice does not come again                                                                                                                                 |
| F-6   | a new device                                                        | press "Send"; close the page; open it again                                      | the selection of camera and microphone at once, the choice does not come again                                                                                                                  |
| F-7   | a new device                                                        | open the settings; close them; reload; set the mode to "Receive" in the settings | the mode reads "Not chosen yet", with no choice of camera and microphone; after the reload the choice is still there; at the end the device is a monitor                                        |
| F-8   | a new device                                                        | press Tab twice, then Enter                                                      | the focus goes to "Watch", then "Send"; then the selection of camera and microphone appears                                                                                                     |
| F-9   | a new device with a screen of 320 × 568                             | turn it to 568 × 320                                                             | in both positions the question, both buttons and the hint are completely visible                                                                                                                |

## Mode

| Id    | Given                                                    | Steps                                                                                  | Expected                                                                                                                     |
| ----- | -------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| M-1 S | cameras "Nursery", "Playroom" and monitor "Kitchen" open | set the mode of "Nursery" to "Receive"                                                 | "Nursery" shows the picture of "Playroom" and no longer its own; "Kitchen" shows only "Playroom"; "Playroom" lists "Nursery" |
| M-2   | monitors "Nursery" and "Kitchen" open                    | set the mode of "Nursery" to "Send", close the settings, confirm camera and microphone | "Kitchen" shows the picture of "Nursery"                                                                                     |
| M-3   | a camera and a monitor open                              | open the settings of both                                                              | the camera offers the choice of camera and microphone, the monitor does not                                                  |

## Settings are kept

| Id  | Given                                 | Steps                                                                                                      | Expected                                                                                        |
| --- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| S-1 | camera "Nursery" open                 | in the settings set the name "Playroom", the third microphone and the second camera; reload; open settings | the camera starts without asking for camera and microphone again; the settings show the changes |
| S-2 | cameras "Nursery" and "Playroom" open | set the mode of "Nursery" to "Receive"; close its page; open it again                                      | it shows the picture of "Playroom" and is listed there as "Nursery"                             |

## Choosing camera and microphone

| Id  | Given                                                                | Steps                                                                | Expected                                                                                      |
| --- | -------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| D-1 | a camera that was never used                                         | open the app                                                         | the selection lists all three microphones and all three cameras, each camera with its picture |
| D-2 | the selection of the first start is open                             | choose the second microphone and second camera; press the top button | the selection closes, the camera shows its picture, and the settings show the chosen two      |
| D-3 | as D-2                                                               | as D-2, with the bottom button                                       | as D-2                                                                                        |
| D-4 | the stored camera is no longer connected, three others are available | open the app; confirm the proposed camera                            | the selection is shown again instead of a picture; after confirming, the picture              |

## Controls

| Id   | Given                                                            | Steps                                                                                                                             | Expected                                                                                                                                                                        |
| ---- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-1  | camera open, then monitor open                                   | press the camera button on the camera; press it again                                                                             | the picture turns black on the monitor and on the camera itself, sound still arrives; then the picture is back                                                                  |
| C-2  | camera open, then monitor open                                   | press the microphone button on the camera; press it again                                                                         | the monitor receives silence, still shows the picture; then sound arrives again                                                                                                 |
| C-3  | camera and monitor open                                          | press the sound button on the monitor; press it again                                                                             | the monitor starts muted; then plays with sound; then is muted again                                                                                                            |
| C-4  | cameras "Nursery", "Playroom" and a monitor open                 | press the fullscreen button of "Playroom"; press it again                                                                         | "Playroom" fills the screen and shows the picture; then the page is back to normal                                                                                              |
| C-5  | monitor open, then camera open                                   | press the camera button on the camera; press it again                                                                             | the picture turns black on the monitor, sound still arrives; then the picture is back                                                                                           |
| C-6  | monitor open, then camera open                                   | press the microphone button on the camera; press it again                                                                         | the monitor receives silence, still shows the picture; then sound arrives again                                                                                                 |
| C-7  | camera and monitor open, both buttons of the camera switched off | reload the camera; press both buttons                                                                                             | from the moment they were switched off, not a single bright frame and no sound arrive at the monitor, and the buttons show "off"; after pressing them, picture and sound arrive |
| C-8  | as C-7                                                           | choose the second microphone in the settings of the camera; press both buttons                                                    | as C-7                                                                                                                                                                          |
| C-9  | as C-7                                                           | choose the third camera in the settings of the camera; press both buttons                                                         | as C-7                                                                                                                                                                          |
| C-10 | as C-7                                                           | camera and microphone break off, and the app opens them again; press both buttons                                                 | as C-7                                                                                                                                                                          |
| C-11 | camera open, both its buttons switched off                       | open a monitor                                                                                                                    | from its first frame on, the monitor gets only black frames and silence                                                                                                         |
| C-12 | as C-7                                                           | take the camera offline; bring it back online; press both buttons                                                                 | as C-7                                                                                                                                                                          |
| C-13 | as C-7                                                           | the connection to the server closes because the version of the app is outdated, and the app reloads by itself; press both buttons | as C-7                                                                                                                                                                          |
| C-14 | as C-7                                                           | close the page of the camera; open it again; press both buttons                                                                   | the buttons show "on" and picture and sound arrive; after pressing them, nothing but black frames and silence                                                                   |
| C-15 | as C-7                                                           | choose the second microphone and the third camera; open a second monitor; reload the first; press both buttons                    | each monitor gets only black frames and silence from its first frame on, also the first one after its reload; after pressing the buttons, both get picture and sound            |
| C-16 | camera and monitor open, only the microphone switched off        | choose the second microphone, then the third camera                                                                               | the picture still arrives, and no sound at any moment                                                                                                                           |
| C-17 | camera and monitor open, only the camera switched off            | as C-16                                                                                                                           | the sound still arrives, and not a single bright frame                                                                                                                          |
| C-18 | as C-7                                                           | set the mode of the camera to "Receive", then back to "Send"; press both buttons                                                  | as C-7                                                                                                                                                                          |

In C-10 the test tells the app that camera and microphone ended. The fake ones cannot be unplugged. In
C-13 the test closes the connection with the code the server uses for an outdated app.

## Camera and microphone in use

"In use" means: opened by the page and not stopped, whatever the page shows.

| Id   | Given                                                                                         | Steps                                                                                 | Expected                                                                                                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| U-1  | camera and monitor open                                                                       | choose the second microphone in the settings of the camera                            | exactly the second microphone and the first camera are in use and sent; the monitor shows the picture and receives sound on the same screen as before, without connecting again            |
| U-2  | camera and monitor open                                                                       | choose the third camera in the settings of the camera                                 | as U-1, with the first microphone and the third camera                                                                                                                                     |
| U-3  | camera and monitor open                                                                       | choose the second microphone, which opens slowly, then the third, which opens at once | the monitor shows the picture and receives sound; once both have opened, only the third microphone and the first camera are in use                                                         |
| U-4  | camera open                                                                                   | choose the third camera, which opens slowly; open a monitor before it has             | once the camera has opened, the monitor shows the picture and receives sound                                                                                                               |
| U-5  | the selection of the first start is open and shows all cameras                                | confirm                                                                               | only the proposed camera and microphone are in use                                                                                                                                         |
| U-6  | camera open                                                                                   | set the mode to "Receive"                                                             | no camera and no microphone is in use                                                                                                                                                      |
| U-7  | camera open                                                                                   | choose the third camera, which opens slowly; set the mode to "Receive" before it has  | once the camera has opened, no camera and no microphone is in use                                                                                                                          |
| U-8  | the selection of the first start is open and shows all cameras                                | set the mode to "Receive"                                                             | no camera and no microphone is in use                                                                                                                                                      |
| U-9  | the selection of the first start is open, the picture of one camera opens slowly              | confirm before it has                                                                 | once it has opened, one camera and one microphone are in use                                                                                                                               |
| U-10 | the selection of the first start is open                                                      | choose the second microphone and the third camera; confirm; reload                    | before and after the reload exactly these two are in use                                                                                                                                   |
| U-11 | camera open                                                                                   | choose the third microphone and the third camera in the settings; reload              | before and after the reload exactly these two are in use                                                                                                                                   |
| U-12 | camera and monitor open, second microphone and third camera chosen, both buttons switched off | the third camera is gone; press both buttons                                          | the first camera takes its place, the second microphone stays in use, no error is shown; nothing but black frames and silence arrive until the buttons are pressed, then picture and sound |
| U-13 | as U-12                                                                                       | the second microphone is gone; press both buttons                                     | as U-12, with the first microphone in its place and the third camera still in use                                                                                                          |

In U-12 and U-13 the test hides the device from the app and has the browser look for one that does not
exist, so the refusal is the browser's own.

## Permission

| Id    | Given                                              | Steps                                      | Expected                                                                                   |
| ----- | -------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| P-1 S | a camera; the browser denies camera and microphone | open the app                               | the message with the hint to reset the permissions and reload; no selection and no picture |
| P-2   | a camera; the browser denies only the camera       | open the app                               | as P-1                                                                                     |
| P-3   | a camera; the browser denies only the microphone   | open the app                               | as P-1                                                                                     |
| P-4   | as P-1, the message is shown                       | allow camera and microphone in the browser | the selection of camera and microphone appears without a reload                            |
| P-5   | camera open; a monitor whose browser denies both   | open the monitor                           | the monitor shows the picture                                                              |

## Offline and outdated

| Id  | Given                                                   | Steps                                          | Expected                                                                                                     |
| --- | ------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| O-1 | camera and monitor open                                 | take the monitor offline; bring it back online | the monitor shows the offline message with the hint to check the network; then the picture, without a reload |
| O-2 | camera and monitor open                                 | take the camera offline; bring it back online  | the camera shows the offline message instead of its picture; then both show the picture again                |
| O-3 | a monitor that has opened the app twice                 | go offline; reload the page                    | the app still opens and shows the offline message                                                            |
| X-1 | the browser holds an earlier version of the app (0.0.1) | open the app; open a camera                    | the app connects as 0.0.1, reloads by itself, connects with the server's version, and shows the picture      |

In X-1 the test hands the browser the current app with its version number replaced by 0.0.1. A real
earlier version is not involved.

## Privacy

| Id    | Given | Steps                                           | Expected                                                                                                                                                           |
| ----- | ----- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T-1 S | —     | open a camera and a monitor; open both settings | every request of the pages, of the offline copy and every WebSocket goes to the app's own address; the video connections have no outside helper servers configured |

T-1 sees what the app asks the browser for. What the browser itself or the server might send is not
observed; the tests run in a network without a way out.

## Server interface

A client is a program that speaks the server's WebSocket interface directly. "Announced" means the
server tells the others about it.

| Id     | Given                                 | Steps                                                                                                            | Expected                                                                           |
| ------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| I-1 S  | —                                     | `GET /`                                                                                                          | 200, an HTML page titled "Yuzukam"                                                 |
| I-2    | —                                     | `GET /manifest.json`                                                                                             | 200, the manifest with the name "Yuzukam"                                          |
| I-3 S  | —                                     | `GET /no-such-file.html`                                                                                         | 404 "Not found"                                                                    |
| I-4    | files exist outside the public folder | `GET` `/../server.js`, `/%2e%2e/server.js`, `/..%2fserver.js`, `/..%2f..%2f..%2f..%2fetc/passwd`, `//etc/passwd` | 404 "Not found" each                                                               |
| I-5 S  | —                                     | `GET /api/connect` without `version`                                                                             | 400 "No version given."                                                            |
| I-6 S  | —                                     | `GET /api/connect` without `uuid`                                                                                | 400 "No uuid given."                                                               |
| I-7 S  | —                                     | `GET /api/connect` with the uuid "nursery"                                                                       | 400 "Invalid uuid."                                                                |
| I-8    | —                                     | `GET /api/connect` with valid parameters, but not as a WebSocket                                                 | 500 "Upgrade failed"                                                               |
| I-9    | one client connected                  | connect a second one                                                                                             | the second gets `connection-confirmed`, the first `client-connected` with its uuid |
| I-10   | two clients connected                 | one disconnects                                                                                                  | the other gets `client-disconnected` with its uuid                                 |
| I-11   | one client connected                  | another connects with version 0.0.1                                                                              | it is closed with code 4464 and gets no message; the first is never told about it  |
| I-12 S | three clients connected               | the first sends a `description` to the second                                                                    | the second gets it unchanged, the third does not                                   |
| I-13   | three clients connected               | the first sends an `introduction` to all                                                                         | the other two get it, the first does not                                           |
| I-14   | one client connected                  | it sends a `description` to an unknown uuid                                                                      | it gets the error "Invalid Recipient."                                             |
| I-15 S | two clients connected                 | the first sends malformed JSON, then a `description` to the second                                               | it gets the error "Invalid JSON."; the second message still arrives                |

## Not covered

The app does not do these yet, tried with the fake devices. Each gets its test together with the fix:

- A device that was gone and is plugged in again is used again at once. Today that happens only when
  the camera is started again. Until then the settings still show the device that is gone.
- A device whose connection to the server breaks off is found by the others again.
- A device without any camera gets an explanation.
- A monitor that plays with sound still does so after the camera was reloaded.
- After leaving fullscreen with the Escape key, one press opens it again.

These the test environment cannot show, or their behaviour is about to change:

- The message shown while the browser asks for permission: the automated browser answers at once.
- The message for a camera that fails although it is permitted (used by another program): the fake
  cameras do not fail.
- Real cameras, microphones and phones, other browsers than Chromium, and devices on different
  networks.
- Two connections with the same uuid, messages that are valid JSON but not a proper message, and who
  may connect at all.
