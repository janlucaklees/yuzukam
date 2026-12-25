# Testcases

What Yuzukam does today, as cases a test can check. Every case has one test with the same id in
`e2e/specs/`. **S** marks a smoke test. How to run them: [README](../README.md#tests).

Unless a case says otherwise:

- Every device is a browser of its own, with its own storage, connected to the real server from the
  production image. No other device is connected.
- Each device has two cameras (`fake_device_0`, `fake_device_1`) with a moving picture and three
  microphones (`Fake Default Audio Input`, `Fake Audio Input 1`, `Fake Audio Input 2`) that beep about
  once a second. Using them is permitted.
- "Open a camera" means: open the app on a device set to camera, confirm the proposed camera and
  microphone, wait for its own picture. "Open a monitor" means: open the app on a device set to
  monitor.
- "Shows the picture" means: frames arrive, they are not black, and they change.
- The app must not throw an uncaught error, nor run into the browser's protection rules, in any browser
  case.

## Watching

| Id    | Given                                                    | Steps                                                                                              | Expected                                                                                                                                      |
| ----- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| W-1 S | camera "Nursery" open                                    | open monitor "Kitchen"                                                                             | the monitor shows the picture and receives sound, over one live video and one live audio track; both sides show the connection as established |
| W-2   | no camera                                                | open monitor "Kitchen", then camera "Nursery"                                                      | first the message that no camera is there, with the hint to open the page on another device; then the picture, and the message is gone        |
| W-3   | cameras "Nursery" and "Playroom" open                    | open monitors "Kitchen" and "Office"                                                               | each monitor shows the picture of both cameras and nothing else; each camera lists both monitors and nothing else                             |
| W-4   | camera "Nursery", monitors "Kitchen" and "Office" open   | close "Kitchen"                                                                                    | the camera no longer lists "Kitchen", still lists "Office"; "Office" still shows the picture                                                  |
| W-5   | camera "Nursery" and monitor "Kitchen" open              | close the camera's page; open it again                                                             | after closing, the monitor shows no camera and the message; after opening, the picture is back, once, without touching the monitor            |
| W-6   | camera "Nursery" and monitor "Kitchen" open              | reload the camera's page                                                                           | the monitor replaces the old screen and shows the picture; the camera lists the monitor                                                       |
| W-7   | cameras "Nursery", "Playroom" and monitor "Kitchen" open | close "Nursery"                                                                                    | "Nursery" disappears from the monitor; "Playroom" still shows the picture                                                                     |
| W-8   | camera with a battery at 50 %, charging; monitor open    | stop charging and set the battery to 100 %, then to 10 %                                           | the monitor shows first the charging symbol, then the plain one with a full bar, then a bar of a tenth of that width                          |
| W-9   | camera and monitor open                                  | open the app in a second tab on the monitor; then on the camera; then close the camera's first tab | the monitor's second tab shows the picture each time, once                                                                                    |

## Device name

| Id  | Given                                                    | Steps                                                             | Expected                                                                        |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| N-1 | —                                                        | open camera "Nursery" and monitor "Kitchen"                       | the monitor labels the picture "Nursery"; the camera says "Kitchen is watching" |
| N-2 | camera "Nursery" and monitor "Kitchen" open              | type "Yuzu-chan 🍋" as the name in the camera's settings          | the monitor shows the new name without a reload, and still the picture          |
| N-3 | camera "Nursery" and monitor "Kitchen" open              | type "Papa" as the name in the monitor's settings                 | the camera says "Papa is watching" without a reload                             |
| N-4 | camera with a name of 198 characters and monitor open    | type three more characters into the name in the camera's settings | the field takes two of them; the monitor shows the name of 200 characters       |
| N-5 | a camera whose stored name is longer than 200 characters | open the camera, then a monitor                                   | the monitor shows the picture and the first 200 characters                      |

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

## PIN

"Signed in" means that the device has entered the PIN before. All devices of the other cases are. The
PIN is "yuzu-Größe 1", and the servers have the same secret unless said otherwise. Wrong PINs are sent to servers of their own, because a server then takes no other
for a while.

| Id     | Given                                                          | Steps                                                                                                                                                                                     | Expected                                                                                                                                                                                       |
| ------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K-1 S  | a client connected                                             | connect with its uuid and no cookie (as the own page and as a program), an empty, invented or unreadable cookie, the PIN as the cookie, or one made from the right PIN without the secret | 401 each; the client stays connected                                                                                                                                                           |
| K-2    | —                                                              | send the right PIN; connect with the cookie                                                                                                                                               | 204 and a cookie that scripts can't read, that no other site can use, that lasts 400 days and does not contain the PIN; with it the connection is accepted, and the cookie renewed             |
| K-3    | a proxy that handles HTTPS                                     | connect                                                                                                                                                                                   | the renewed cookie is only sent over HTTPS                                                                                                                                                     |
| K-4    | —                                                              | send the right PIN from a page of another host                                                                                                                                            | 403, no cookie                                                                                                                                                                                 |
| K-5    | a PIN with the letter "ö"                                      | send it with the letter made up of two characters                                                                                                                                         | 204                                                                                                                                                                                            |
| K-6    | a cookie of a signed-in device                                 | use it on a restarted server; on one with another PIN, with another secret, without a secret                                                                                              | accepted; 401 each                                                                                                                                                                             |
| K-7 S  | a client connected                                             | send 100 wrong PINs at once; then the right one; then connect with a cookie                                                                                                               | 5 are looked at, all others get 429 and the time to wait, at most 60 seconds, also the right one; the signed-in devices don't notice                                                           |
| K-8    | —                                                              | send a PIN of 1 MB                                                                                                                                                                        | 413; the right one is accepted afterwards                                                                                                                                                      |
| K-9 S  | a server without a PIN, or with one of 5 characters            | send nothing, its own PIN, another one; connect with and without a cookie                                                                                                                 | 401 each; the reason is that no PIN is set                                                                                                                                                     |
| K-10   | one client connected                                           | another connects with version 0.0.1 and no cookie                                                                                                                                         | it is closed with code 4464 and gets no message; the first is never told about it                                                                                                              |
| K-11 S | camera "Nursery" open; monitor "Kitchen" that is not signed in | open the monitor; enter the PIN; close it; open it again                                                                                                                                  | first only the question for the PIN, no settings, and the others don't learn about the device; then the picture; at the end the picture at once                                                |
| K-12   | a new device that is not signed in                             | press Tab, type the PIN, press Enter                                                                                                                                                      | first the question for the PIN, without the choice of the mode; then that choice                                                                                                               |
| K-13   | a new device that is not signed in                             | enter five wrong PINs; reload; enter the right one; wait; enter it again                                                                                                                  | each wrong one is explained; after the fifth, and again after the reload, the time until the next try is shown and the button is off; after at most a minute it is on, and the PIN is accepted |
| K-14   | a server without a PIN, or with one of 5 characters            | open the app; set a PIN on the server                                                                                                                                                     | first how to set one, without settings; then the app goes on by itself                                                                                                                         |
| K-15   | camera and monitor open                                        | start the server with another PIN; enter that one on both                                                                                                                                 | both ask for the PIN by themselves, show no picture, and the camera and microphone are off; then the monitor shows the picture                                                                 |
| K-16   | camera and monitor open                                        | stop the server; start it again                                                                                                                                                           | the picture goes on all the time, without the question for the PIN and without a reload                                                                                                        |
| K-17   | a device that has opened the app twice                         | stop the server; reload; start the server                                                                                                                                                 | first the message that the server does not answer, then the app goes on by itself                                                                                                              |
| K-18   | a server without a secret, or with one of 31 characters        | use a cookie made with that secret, and one made from the PIN alone; send the right PIN and use its cookie                                                                                | 401 each; then accepted                                                                                                                                                                        |
| K-19   | a server without a proper secret                               | enter the PIN; restart the server; enter the PIN again                                                                                                                                    | the app opens; it asks for the PIN by itself; it opens again                                                                                                                                   |
| K-20   | a server behind HTTPS that also answers over HTTP              | sign in over HTTPS and over HTTP                                                                                                                                                          | cookies with different names, as a browser lets HTTP neither use nor replace the one of HTTPS; both are accepted                                                                               |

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

| Id  | Given                                                              | Steps                                                                | Expected                                                                                 |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| D-1 | a camera that was never used                                       | open the app                                                         | the selection lists all three microphones and both cameras, each camera with its picture |
| D-2 | the selection of the first start is open                           | choose the second microphone and second camera; press the top button | the selection closes, the camera shows its picture, and the settings show the chosen two |
| D-3 | as D-2                                                             | as D-2, with the bottom button                                       | as D-2                                                                                   |
| D-4 | the stored camera is no longer connected, two others are available | open the app; confirm the proposed camera                            | the selection is shown again instead of a picture; after confirming, the picture         |

## Controls

| Id  | Given                                            | Steps                                                     | Expected                                                                                                       |
| --- | ------------------------------------------------ | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| C-1 | camera open, then monitor open                   | press the camera button on the camera; press it again     | the picture turns black on the monitor and on the camera itself, sound still arrives; then the picture is back |
| C-2 | camera open, then monitor open                   | press the microphone button on the camera; press it again | the monitor receives silence, still shows the picture; then sound arrives again                                |
| C-3 | camera and monitor open                          | press the sound button on the monitor; press it again     | the monitor starts muted; then plays with sound; then is muted again                                           |
| C-4 | cameras "Nursery", "Playroom" and a monitor open | press the fullscreen button of "Playroom"; press it again | "Playroom" fills the screen and shows the picture; then the page is back to normal                             |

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

| Id     | Given                                 | Steps                                                                                                                                                                                                                           | Expected                                                                                                                                        |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 S  | —                                     | `GET /`                                                                                                                                                                                                                         | 200, an HTML page titled "Yuzukam"                                                                                                              |
| I-2    | —                                     | `GET /manifest.json`                                                                                                                                                                                                            | 200, the manifest with the name "Yuzukam"                                                                                                       |
| I-3 S  | —                                     | `GET /no-such-file.html`                                                                                                                                                                                                        | 404 "Not found"                                                                                                                                 |
| I-4    | files exist outside the public folder | `GET` `/../server.js`, `/%2e%2e/server.js`, `/..%2fserver.js`, `/..%2f..%2f..%2f..%2fetc/passwd`, `//etc/passwd`                                                                                                                | 404 "Not found" each                                                                                                                            |
| I-5 S  | —                                     | `GET /api/connect` without `version`                                                                                                                                                                                            | 400 "No version given."                                                                                                                         |
| I-6 S  | —                                     | `GET /api/connect` without `uuid`                                                                                                                                                                                               | 400 "No uuid given."                                                                                                                            |
| I-7 S  | —                                     | `GET /api/connect` with the uuid "nursery"                                                                                                                                                                                      | 400 "Invalid uuid."                                                                                                                             |
| I-8    | —                                     | `GET /api/connect` with valid parameters and signed in, but not as a WebSocket                                                                                                                                                  | 426 "Expected a WebSocket connection."                                                                                                          |
| I-9    | one client connected                  | connect a second one                                                                                                                                                                                                            | the second gets `connection-confirmed`, the first `client-connected` with its uuid                                                              |
| I-10   | two clients connected                 | one disconnects                                                                                                                                                                                                                 | the other gets `client-disconnected` with its uuid                                                                                              |
| I-11   | one client connected                  | another connects with version 0.0.1                                                                                                                                                                                             | it is closed with code 4464 and gets no message; the first is never told about it                                                               |
| I-12 S | three clients connected               | the first sends a `description` to the second                                                                                                                                                                                   | the second gets it unchanged, the third does not                                                                                                |
| I-13   | three clients connected               | the first sends an `introduction` to all                                                                                                                                                                                        | the other two get it, the first does not                                                                                                        |
| I-14   | one client connected                  | it sends a `description` to an unknown uuid                                                                                                                                                                                     | it gets the error "Invalid Recipient."                                                                                                          |
| I-15 S | two clients connected                 | the first sends malformed JSON, then a `description` to the second                                                                                                                                                              | it gets the error "Invalid JSON."; the second message still arrives                                                                             |
| I-16 S | —                                     | connect with the `Origin` of another host, another port of the same host, a host that only starts alike, `null`, or an unreadable one                                                                                           | 403 each                                                                                                                                        |
| I-17   | —                                     | connect with the `Origin` of the own page, directly and behind a proxy that handles HTTPS (host kept, with and without a port), or without one                                                                                  | connected each                                                                                                                                  |
| I-18   | two clients connected                 | the second connects again with its uuid; then leaves                                                                                                                                                                            | its old connection is closed with code 4499; the first is not told that it left, and still reaches it; when it really leaves, the first is told |
| I-19   | two clients connected                 | another connects with the uuid of the second and version 0.0.1                                                                                                                                                                  | it is closed with code 4464; the second still gets messages and is not announced as gone                                                        |
| I-20 S | two clients connected                 | the first sends `null`, other JSON that is no proper message, unknown subjects, wrong types, overlong texts, another device's uuid in the payload, or an announcement only the server makes; then a `description` to the second | it gets the error "Invalid message."; the second gets only the `description`                                                                    |
| I-21   | one client connected                  | it sends bytes that are not text                                                                                                                                                                                                | it gets the error "Invalid JSON."                                                                                                               |
| I-22   | one client connected                  | it sends JSON nested 30,000 levels deep                                                                                                                                                                                         | it gets the error "Invalid message."                                                                                                            |
| I-23   | two clients connected                 | the first sends a `description` just below 64 KiB to the second                                                                                                                                                                 | the second gets it                                                                                                                              |
| I-24 S | three clients connected               | the first sends a `description` above 64 KiB to the second; then the third sends one                                                                                                                                            | the first is disconnected; the second gets only the message of the third                                                                        |
| I-25   | two clients connected                 | the first claims to be "server", or another device, in a message to the second and in one to all                                                                                                                                | the second gets both with the first one's uuid as the sender                                                                                    |
| I-26   | —                                     | `GET` the start page, the service worker, an unknown file, `/api/connect`, `/api/access`                                                                                                                                        | each answer limits the page to its own server and its own scripts, forbids embedding, and gives camera and microphone only to Yuzukam           |
| I-27   | two clients connected                 | the second connects again with its uuid and sends an `introduction` to all, as a newly opened page does                                                                                                                         | the first is told that the old one left, then gets the `introduction`                                                                           |

## Foreign pages

Yuzukam and another page open in the same browser. All but B-2 run in Firefox, because
Chromium by itself keeps foreign pages away from a server in the local network.

| Id  | Given | Steps                                                                             | Expected                                                     |
| --- | ----- | --------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| B-1 | —     | a page of another service on the same host embeds Yuzukam                         | the browser refuses, naming Yuzukam's rule against embedding |
| B-2 | —     | something in Yuzukam's page contacts another host, or adds a script to the page   | the browser blocks both                                      |
| B-3 | —     | a page of another host opens a WebSocket to Yuzukam; then Yuzukam's own page does | only the own page is connected                               |
| B-4 | —     | as B-3, with a page of another service on the same host                           | as B-3                                                       |

## Not covered

The app does not do these yet, tried with the fake devices. Each gets its test together with the fix:

- Muting the microphone or switching the camera off reaches a monitor that was already open before
  the camera.
- Choosing another camera or microphone in the settings reaches a monitor that is already watching.
- A microphone or camera that was switched off stays off when another one is chosen.
- A device whose connection to the server breaks off is found by the others again.
- Switching a camera to monitor turns its camera and microphone off.
- A device without any camera gets an explanation.
- A monitor that plays with sound still does so after the camera was reloaded.
- After leaving fullscreen with the Escape key, one press opens it again.

These the test environment cannot show, or their behaviour is about to change:

- Whether the chosen camera and microphone are the ones in use. With the fake devices the browser
  always opens the first ones; whether that also happens with real devices is not known. The tests only
  check that the choice is offered and remembered.
- The message shown while the browser asks for permission: the automated browser answers at once.
- The message for a camera that fails although it is permitted (used by another program): the fake
  cameras do not fail.
- Real cameras, microphones and phones, other browsers than Chromium, and devices on different
  networks.
- A signed-in device that takes the place of another one by using its uuid.
