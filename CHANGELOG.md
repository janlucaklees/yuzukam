# Changelog

## [2.0.0](https://github.com/janlucaklees/yuzukam/compare/v1.0.0...v2.0.0) (2026-12-31)


### ⚠ BREAKING CHANGES

* whoever hosts Yuzukam needs a second container for the backend and a rule for /api/ in the reverse proxy, see README.md.

### Features

* give the frontend a server of its own ([3bb4ee6](https://github.com/janlucaklees/yuzukam/commit/3bb4ee6af31667c53e946569bbf6cb723c015977))
* publish an image with the version number for each release ([a7fd197](https://github.com/janlucaklees/yuzukam/commit/a7fd197a61eda1c6b3f1462b5c7c8ca618cfa47d))
* publish an image with the version number for each release ([f817d1b](https://github.com/janlucaklees/yuzukam/commit/f817d1be5f1960a8b00a1cca295a57765b0764c6))


### Bug Fixes

* keep closing settings from catching taps ([0622063](https://github.com/janlucaklees/yuzukam/commit/0622063d9e43f5351135839121c118cfff6e6eed))
* open the copy of the app instead of an error page ([cf5778e](https://github.com/janlucaklees/yuzukam/commit/cf5778e036d57806d05bd34b3842af83bdaf96d0))
* pause between reloads while pages and server differ ([483eb04](https://github.com/janlucaklees/yuzukam/commit/483eb040b084d92331ea7994911c9a3fa842f2da))
* reconnect every 30 seconds at the latest ([f00e06d](https://github.com/janlucaklees/yuzukam/commit/f00e06dfb56ba13f57a0c24b89d5afebcfc425ae))

## [1.0.0](https://github.com/janlucaklees/yuzukam/compare/v0.5.0...v1.0.0) (2026-12-30)


### ⚠ BREAKING CHANGES

* Whether two devices are in the same home network is no longer made sure of. Someone with a paired device can watch wherever a connection to the camera comes about, for example over a VPN.
* TRUSTED_PROXIES and MAX_CONNECTIONS have to be set.
* pair devices into families that share one server
* refuse to start without a proper PIN
* Yuzukam can't be used until YUZUKAM_PIN is set.

### Features

* add a way to try a checkout on other devices ([238f289](https://github.com/janlucaklees/yuzukam/commit/238f28982b300930a93a60c63886da4c0d97deb6))
* add privacy notice and imprint, and delete everything on leaving ([c1f3da9](https://github.com/janlucaklees/yuzukam/commit/c1f3da9258d16c5a33cb526c81dfb5ce61b36d99))
* add privacy notice and imprint, and delete everything on leaving ([7cf238b](https://github.com/janlucaklees/yuzukam/commit/7cf238bcabc50f8217bc8267cd100ec2e7b50469))
* ask a new device whether it should watch or send ([727f193](https://github.com/janlucaklees/yuzukam/commit/727f1934d44136a36c77c96c1a5dff70c68a5103))
* ask a new device whether it should watch or send ([ae320e5](https://github.com/janlucaklees/yuzukam/commit/ae320e577f8dc2bca8e8334c579acb246a96e9da))
* let only devices in that know the PIN ([8e40b60](https://github.com/janlucaklees/yuzukam/commit/8e40b60efc2d2b029ecf5ba308adcfbaadd864be))
* name the address and phone number of the operator ([96df547](https://github.com/janlucaklees/yuzukam/commit/96df5470e453df160c3d7c0ff3bbd4eafd0ceead))
* name the modes by where the device stays ([38e84b4](https://github.com/janlucaklees/yuzukam/commit/38e84b4e00aa104e21ffd7e8499f7681196fac85))
* pair devices into families that share one server ([f3f9a6c](https://github.com/janlucaklees/yuzukam/commit/f3f9a6ce9765e40ef7a277b1187fa196da699734))
* refuse to start without a proper PIN ([022456c](https://github.com/janlucaklees/yuzukam/commit/022456c600bc40cd549934cf9b34e96e547532ee))
* rely on the encryption instead of checking the route ([a14f836](https://github.com/janlucaklees/yuzukam/commit/a14f836745b711c3af1f0aa20e2b01815c568b63))
* send names and battery levels from device to device ([76f07fc](https://github.com/janlucaklees/yuzukam/commit/76f07fc969aa91834c8fb1af001380f26365eabf))
* speak German and Japanese as well as English ([5bb749b](https://github.com/janlucaklees/yuzukam/commit/5bb749b6762afce31b977f7c58e1180965bc50ff))
* speak German and Japanese as well as English ([eae22bb](https://github.com/janlucaklees/yuzukam/commit/eae22bbaaa8667e4eee12d76925d57dbc0419f9d))


### Bug Fixes

* accept a key in the pairing only in its one proper spelling ([16e3b09](https://github.com/janlucaklees/yuzukam/commit/16e3b09e3075e4a2c3a9b3314198d4037b919d88))
* accept a link to a family only after a moment ([f58e9d5](https://github.com/janlucaklees/yuzukam/commit/f58e9d520d98f1bc23952af3de459417032ca817))
* accept a link to a family only after a moment ([7946b8e](https://github.com/janlucaklees/yuzukam/commit/7946b8e724d88aed0c3cbe0d3afe939ff0f23cc5))
* ask every camera to tell the room that it listens ([4b685c1](https://github.com/janlucaklees/yuzukam/commit/4b685c1673b3c30d618cd2aeaaa6e6ca86956242))
* ask the browser to keep the pairing ([c2d3997](https://github.com/janlucaklees/yuzukam/commit/c2d39979391f980c0eda10bbcf12b9b668fb8473))
* call a camera missing only when the browser says so ([1ad1330](https://github.com/janlucaklees/yuzukam/commit/1ad133090ac08552c5e3c6728b18dcbed5659f3e))
* close the findings of the security audit ([9207e61](https://github.com/janlucaklees/yuzukam/commit/9207e61d28be7c19bbe627a2821f58fa9c67cfd5))
* close the findings of the security audit ([e348526](https://github.com/janlucaklees/yuzukam/commit/e348526bc77a48aa47402fbfc0a299f458166e70))
* correct two typos in the English texts ([611a8b8](https://github.com/janlucaklees/yuzukam/commit/611a8b819f52172d62868279f3388787a376f464))
* count every message to the server for its internet address ([1949e1f](https://github.com/janlucaklees/yuzukam/commit/1949e1f542d211d500cf79f8ebfd904923b65572))
* count every message to the server for its internet address ([a1f79ce](https://github.com/janlucaklees/yuzukam/commit/a1f79ce7065c5bf4cea4a6cda50f3f7178c8d980))
* count the pings of the WebSocket protocol as well ([fd4a52c](https://github.com/janlucaklees/yuzukam/commit/fd4a52c4f9cff4c2655764e0f22e290d5e033896))
* don't take another device's word for a route that is visibly foreign ([50e1544](https://github.com/janlucaklees/yuzukam/commit/50e1544d29b0cf211cd570e6631cc57184087db9))
* end the connection to a monitor that is already gone ([349e04c](https://github.com/janlucaklees/yuzukam/commit/349e04c2bb98c5105cf909cff4fcc7af35cc811a))
* explain a missing camera or microphone and offer to watch ([7aaf40c](https://github.com/janlucaklees/yuzukam/commit/7aaf40c80e4bb93c5148f5b6556c440759173b56))
* give the families a version of their own ([83a65c7](https://github.com/janlucaklees/yuzukam/commit/83a65c737a89d0394bf90a9f773d499a2858576c))
* harden the server against foreign pages and malformed messages ([d907884](https://github.com/janlucaklees/yuzukam/commit/d9078843bbb9fa1e6ad1390a76a7b23a3b6a1949))
* harden the server against foreign pages and malformed messages ([c1ba122](https://github.com/janlucaklees/yuzukam/commit/c1ba122527e322243ad51d02b9fee7ed384f47ef))
* have devices find each other again, with the sound on ([33f039d](https://github.com/janlucaklees/yuzukam/commit/33f039dec4c09cd067d2e3a354201be27beba819))
* have devices find each other again, with the sound on ([9c28acd](https://github.com/janlucaklees/yuzukam/commit/9c28acdab8e372c550e3be74f14b6f1fa1e853a3))
* keep camera and microphone off until switched on again ([a6e27ae](https://github.com/janlucaklees/yuzukam/commit/a6e27ae1ef0102f1e15dc5844fccefa66a58dac0))
* keep camera and microphone off until switched on again ([af2ad43](https://github.com/janlucaklees/yuzukam/commit/af2ad431717004ed47757a56e2c0d9848226992d))
* keep camera and microphone off when the camera was offline ([6f82641](https://github.com/janlucaklees/yuzukam/commit/6f82641e24cf9127fc8e74611feb0c587ad9159b))
* keep device names within the length the server accepts ([936f8e5](https://github.com/janlucaklees/yuzukam/commit/936f8e5cf14b4005d24fb1b382df9df5670e2064))
* keep network candidates with the connection they belong to ([876dea9](https://github.com/janlucaklees/yuzukam/commit/876dea9221449ba8d8166af0b20f298c3908f13b))
* keep outsiders from making the cookie of a PIN ([34c64c9](https://github.com/janlucaklees/yuzukam/commit/34c64c9aa3461f418d3cca70aafc852315af9d80))
* let the settings scroll on a phone in landscape ([c2c8d10](https://github.com/janlucaklees/yuzukam/commit/c2c8d1028fa476254d770ba56b2ea218551a5732))
* make the pairing code too long to work out in advance ([a57a0bb](https://github.com/janlucaklees/yuzukam/commit/a57a0bbc9635078a47f03ee29d5c711f9b3936b6))
* open the chosen devices and keep "off" across a reload ([1fc4c3a](https://github.com/janlucaklees/yuzukam/commit/1fc4c3ac487ff34e73a955b18338677e9ba83e84))
* refuse a list of proxies with an empty entry ([7d323ee](https://github.com/janlucaklees/yuzukam/commit/7d323ee6d305159c7161c66502545ffb7c97da8a))
* refuse to start without the settings of the server ([5555f74](https://github.com/janlucaklees/yuzukam/commit/5555f74df68f07ed1666364d4dbeee57af21fe13))
* release the devices when listing them fails ([d4abd12](https://github.com/janlucaklees/yuzukam/commit/d4abd1284b394947c73628843a4d6ecb10fc5e34))
* say that a device is in only once it has confirmed that ([2ad7dac](https://github.com/janlucaklees/yuzukam/commit/2ad7dac9eae912c5562b666903ae18eddb53d966))
* say that a device is in only once it has confirmed that ([55b35bd](https://github.com/janlucaklees/yuzukam/commit/55b35bd112e34d4a5f445e870b3902ce133b6085))
* self-host the Chewy font instead of loading Google Fonts ([753c85b](https://github.com/janlucaklees/yuzukam/commit/753c85bb9b79a1d2b4aa52e80df1c5342c60ea1a))
* self-host the Chewy font instead of loading Google Fonts ([3b46c64](https://github.com/janlucaklees/yuzukam/commit/3b46c64c61532ada74d57111d2c6b2c3bf2211e2))
* show the name of a camera that tells it before the route is checked ([879dfa4](https://github.com/janlucaklees/yuzukam/commit/879dfa4425557ce8069c81e617b2e4a1860717b5))
* start the camera when the browser hides its devices ([ac5ddf0](https://github.com/janlucaklees/yuzukam/commit/ac5ddf0a8ac15af033ec65c8860e63fef3e849f7))
