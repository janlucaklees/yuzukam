import type { JSX } from '@solidjs/web';

import Contact from './Contact';

export default function PrivacyDe(): JSX.Element {
	return (
		<>
			<p>
				Kurz gesagt: Bild und Ton gehen direkt von Gerät zu Gerät und kommen nie
				auf meinen Server. Der Server liefert die App aus und macht deine Geräte
				miteinander bekannt. Dabei sieht er deine Internetadresse und einige
				technische Angaben, speichert sie aber nicht. Es gibt kein Konto, keine
				Werbung, keine Auswertung und kein Tracking.
			</p>

			<h2>Wer verantwortlich ist</h2>
			<Contact />

			<h2>Was der Server sieht</h2>
			<ul>
				<li>
					deine Internetadresse (IP-Adresse) und was dein Browser bei jedem
					Aufruf mitschickt, etwa seinen Namen und seine Sprache
				</li>
				<li>
					eine zufällige Kennung deines Geräts und eine deiner Familie. Beide
					bleiben gleich, solange das Gerät in der Familie ist.
				</li>
				<li>
					welches deiner Geräte welchem anderen wann eine Nachricht schickt, von
					welcher Art und wie groß sie ist. Daraus lässt sich schließen, welches
					Gerät filmt. Den Inhalt sieht der Server nicht, er ist verschlüsselt.
				</li>
			</ul>
			<p>
				Der Server vergleicht die Internetadressen von zwei Geräten, die sich
				verbinden wollen, und sagt beiden, ob sie wahrscheinlich im selben Netz
				sind. So kann dir die App raten, was zu tun ist, wenn es nicht klappt.
				Die Adressen selbst gibt er nicht weiter.
			</p>
			<p>
				Das ist nötig, um die App auszuliefern und deine Geräte zu verbinden.
				Rechtsgrundlage ist mein berechtigtes Interesse, den Dienst anzubieten
				und sicher zu betreiben (Art. 6 Abs. 1 Buchst. f DSGVO).
			</p>
			<p>
				Der Server hält diese Angaben nur im Arbeitsspeicher und nur, solange
				dein Gerät verbunden ist. Deine Internetadresse bleibt dort bis zu zwei
				Minuten länger, zusammen damit, wie stark sie den Server genutzt hat,
				damit ihn niemand überlasten kann. Er führt kein Protokoll darüber, wer
				sich verbindet. Tritt ein Fehler auf, kann eine Fehlermeldung deine
				Internetadresse enthalten. Sie dient nur der Fehlersuche und wird
				gelöscht, sobald das Fehlerprotokoll seine feste Größe erreicht.
			</p>

			<h2>Was nur deine Geräte sehen</h2>
			<p>
				Bild, Ton, die Namen deiner Geräte und ihr Akkustand gehen verschlüsselt
				und direkt von Gerät zu Gerät. Die Adressen deiner Geräte in deinem Netz
				tauschen sie über den Server aus, aber so verschlüsselt, dass er sie
				nicht lesen kann. Ich habe auf nichts davon Zugriff. Aufgezeichnet wird
				nichts.
			</p>
			<p class="notice">
				Yuzukam hört und sieht jeden im Raum. Sag bitte allen Bescheid, zum
				Beispiel dem Babysitter. Wer andere heimlich abhört, kann sich strafbar
				machen.
			</p>

			<h2>Was auf deinem Gerät gespeichert wird</h2>
			<ul>
				<li>
					das Geheimnis deiner Familie, verschlüsselt, und ein zufälliger
					Schlüssel deines Geräts, aus dem seine Kennung folgt, damit du es nur
					einmal koppeln musst
				</li>
				<li>
					was du einstellst: Name, Platz des Geräts, Kamera, Mikrofon und
					Sprache
				</li>
				<li>ein Merker, damit die App sich nicht ständig selbst neu lädt</li>
				<li>
					ob Kamera und Mikrofon gerade an sind und bei welchen Kameras der Ton
					an ist, bis du den Tab schließt
				</li>
				<li>eine Kopie der App, damit sie auch ohne Internet startet</li>
			</ul>
			<p>
				All das ist für die Funktion nötig, die du benutzt. Deshalb fragt dich
				die App nicht um Einwilligung (§ 25 Abs. 2 Nr. 2 TDDDG). „Familie
				verlassen“ löscht alles davon bis auf die Kopie der App, die nichts über
				dich verrät. Alles zusammen löschst du in deinem Browser über die
				Websitedaten.
			</p>

			<h2>Wer die Daten bekommt</h2>
			<p>
				Ich gebe nichts weiter. Der Server steht bei mir zu Hause in
				Deutschland. Die App lädt nichts von anderen Anbietern.
			</p>

			<h2>Wenn du mir schreibst</h2>
			<p>
				Dann verwende ich deine Adresse und deine Nachricht, um dir zu antworten
				(Art. 6 Abs. 1 Buchst. f DSGVO), und lösche sie, wenn die Sache erledigt
				ist und keine gesetzliche Frist entgegensteht. Meine E-Mails laufen über
				MXroute, ein Unternehmen mit Sitz in den USA. Dort gilt kein Datenschutz
				wie in der EU. Schick mir also nichts Vertrauliches per E-Mail.
			</p>

			<h2>Deine Rechte</h2>
			<p>
				Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung
				der Verarbeitung und Datenübertragbarkeit (Art. 15 bis 20 DSGVO).
				Schreib mir einfach. Weil der Server nichts speichert und dich nicht
				kennt, kann ich dir meist nur bestätigen, dass ich nichts über dich habe
				(Art. 11 DSGVO).
			</p>
			<p>
				Du kannst dich auch bei einer Datenschutz-Aufsichtsbehörde beschweren,
				zum Beispiel bei der an deinem Wohnort.
			</p>
			<div class="notice">
				<p>
					<strong>Dein Recht auf Widerspruch:</strong> Du kannst der
					Verarbeitung, die auf meinem berechtigten Interesse beruht, jederzeit
					aus Gründen widersprechen, die sich aus deiner besonderen Situation
					ergeben (Art. 21 DSGVO). Eine Nachricht an die Adresse oben genügt.
				</p>
			</div>
			<p>
				Du musst mir keine Daten geben. Ohne deine Internetadresse und die
				Kennungen können deine Geräte sich aber nicht finden. Automatische
				Entscheidungen über dich gibt es nicht.
			</p>

			<p>Stand: 1. Januar 2027</p>
		</>
	);
}
