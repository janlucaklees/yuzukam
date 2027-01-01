import type { JSX } from '@solidjs/web';

import Contact from './Contact';

export default function PrivacyEn(): JSX.Element {
	return (
		<>
			<p>
				In short: picture and sound go straight from device to device and never
				reach my server. The server delivers the app and introduces your devices
				to each other. In doing so it sees your internet address and some
				technical details, but does not store them. There is no account, no
				advertising, no analytics and no tracking.
			</p>
			<p>This is a translation. The German text is the one that counts.</p>

			<h2>Who is responsible</h2>
			<Contact />

			<h2>What the server sees</h2>
			<ul>
				<li>
					your internet address (IP address) and what your browser sends along
					with every request, such as its name and language
				</li>
				<li>
					a random id of your device and one of your family. Both stay the same
					for as long as the device is in the family.
				</li>
				<li>
					which of your devices sends a message to which other one and when,
					what kind of message it is and how large. This gives away which device
					films. The server does not see the content: it is encrypted.
				</li>
			</ul>
			<p>
				The server compares the internet addresses of two devices that want to
				connect, and tells both whether they are probably in the same network.
				That way the app can advise you when it does not work. It does not pass
				on the addresses themselves.
			</p>
			<p>
				This is needed to deliver the app and to connect your devices. The legal
				basis is my legitimate interest in offering the service and running it
				safely (Art. 6(1)(f) GDPR).
			</p>
			<p>
				The server keeps these details in memory only, and only while your
				device is connected. Your internet address stays there up to two minutes
				longer, with how much it has used the server, so that nobody can
				overload it. It writes no log of who connects. When something goes
				wrong, an error message can contain your internet address. It only
				serves to find the error, and is deleted once the error log reaches its
				fixed size.
			</p>

			<h2>What only your devices see</h2>
			<p>
				Picture, sound, the names of your devices and their battery level go
				encrypted and straight from device to device. Your devices exchange
				their addresses in your network over the server, but encrypted so that
				it can't read them. I have no access to any of this. Nothing is
				recorded.
			</p>
			<p class="notice">
				Yuzukam hears and sees everyone in the room. Please tell them, the
				babysitter for example. Secretly listening to others can be a crime.
			</p>

			<h2>What is stored on your device</h2>
			<ul>
				<li>
					the secret of your family, encrypted, and a random key of your device,
					from which its id follows, so that you have to pair it only once
				</li>
				<li>
					what you set: name, place of the device, camera, microphone and
					language
				</li>
				<li>a note that keeps the app from reloading itself again and again</li>
				<li>
					whether camera and microphone are switched on, and for which cameras
					the sound is on, until you close the tab
				</li>
				<li>a copy of the app, so that it starts without internet too</li>
			</ul>
			<p>
				All of it is needed for what you use the app for. That is why the app
				does not ask for your consent (section 25(2) no. 2 of the German TDDDG).
				“Leave the family” deletes all of it except the copy of the app, which
				says nothing about you. To delete everything, clear the site data in
				your browser.
			</p>

			<h2>Who gets the data</h2>
			<p>
				I pass nothing on. The server stands in my home in Germany. The app
				loads nothing from other providers.
			</p>

			<h2>When you write to me</h2>
			<p>
				I then use your address and your message to answer you (Art. 6(1)(f)
				GDPR), and delete them when the matter is settled and no legal retention
				period applies. My e-mail runs through MXroute, a company based in the
				USA, where data is not protected the way it is in the EU. So please send
				me nothing confidential by e-mail.
			</p>

			<h2>Your rights</h2>
			<p>
				You have the right to access, rectification, erasure, restriction of
				processing and data portability (Art. 15 to 20 GDPR). Just write to me.
				As the server stores nothing and does not know you, I can usually only
				confirm that I have nothing about you (Art. 11 GDPR).
			</p>
			<p>
				You can also complain to a data protection authority, for example the
				one where you live.
			</p>
			<div class="notice">
				<p>
					<strong>Your right to object:</strong> you can object at any time, on
					grounds relating to your particular situation, to the processing that
					is based on my legitimate interest (Art. 21 GDPR). A message to the
					address above is enough.
				</p>
			</div>
			<p>
				You don't have to give me any data. But without your internet address
				and the ids, your devices can't find each other. There are no automated
				decisions about you.
			</p>

			<p>As of 1 January 2027</p>
		</>
	);
}
