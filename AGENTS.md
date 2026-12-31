# SWQuiz – Anleitung für AI-Agents (und Menschen)

SWQuiz ist ein Lernsystem wie Anki, dessen Wiederholungen sich auf den Prüfungstag
jedes Themas ausrichten. Inhalte sind reine JSON-Dateien. **Du musst keinen Code
ändern, um Prüfungen oder Fragen hinzuzufügen.**

## Neue Prüfung / neues Thema anlegen

1. Lege einen Ordner unter `exams/` an. Name: Kleinbuchstaben, Ziffern, `-`
   (z. B. `exams/anatomie-obere-extremitaet/`). Oder:
   `npm run new-exam -- <ordner> "<Prüfung>" "<Thema>" <JJJJ-MM-TT>`
2. Lege darin `meta.json` an:

   ```json
   {
     "exam": "Anatomie Testat 1",
     "topic": "Obere Extremität",
     "date": "2027-03-12",
     "color": "#4f7cff",
     "description": "Optional, kurze Beschreibung"
   }
   ```

   - `exam` = Name der Prüfung. Ordner mit gleichem `exam` werden in der App
     gruppiert (eine Prüfung kann mehrere Themen-Ordner haben).
   - `topic` = Thema dieses Ordners.
   - `date` = Prüfungstag, **immer** `JJJJ-MM-TT`. Danach richtet sich das Timing.
     Steht der Tag noch nicht fest: `null` (dann läuft das Thema wie normales Anki).
     Nie ein Datum erfinden.
   - optional: `color` (Hex), `description`, `archived: true` (blendet das Thema
     aus „Alles Fällige“ aus), `shuffle: false` (Antworten nicht mischen).
   - optional: `hidden: true` nimmt die Prüfung vorerst ganz aus der App (SWQuiz und
     MedQuiz, für alle). Fragen, Bilder und Fortschritt bleiben erhalten; Zeile
     entfernen und sie ist mit altem Stand wieder da.
   - optional: `formerDates: ["2026-12-14"]`, frühere Prüfungstage, wenn die Prüfung
     einen neuen Tag bekommt (z. B. Modul kommt in die SAP). Alte Antworten behalten
     so ihre damaligen Intervalle. **Beim Ändern von `date` nach einer geschriebenen
     Prüfung immer den alten Tag hier eintragen**, sonst werden Intervalle zu lang.
   - optional: `semester: 1` (Gruppierung in MedQuiz).
   - optional: `formerIds: ["alter-ordner"]`, wenn ein Ordner umbenannt oder mit
     anderen zusammengelegt wurde. Der Lernfortschritt unter dem alten Namen bleibt
     erhalten, solange die Fragen-`id`s gleich bleiben.
3. Lege Fragen als `.json` in `questions/` ab (beliebig viele Dateien, Unterordner
   erlaubt, Dateien werden alphabetisch geladen, also gern `01-…`, `02-…`).
4. Bilder nach `images/`, Lernunterlagen als Markdown nach `notes/`.
5. **Immer prüfen:** `npm run validate` (oder `npm run validate -- <ordner>`).
   Fehlerhafte Fragen werden in der App übersprungen und im Thema angezeigt.

### SAPs (Semesterabschlussprüfungen)

Es gibt mehrere SAPs. In jeder kommen bestimmte Module wieder. Eine SAP ist eine Kategorie
mit ihren Modulen als Unterkategorien, jede mit eigenem Tag:

| `exam` | `examName` | `date` | Module |
| --- | --- | --- | --- |
| `SAP 1` | Gesamtprüfung Naturwissenschaftliche Grundlagen | 2027-02-08 (vorläufig) | `zug` |

In der `meta.json` jedes Moduls: `"exam": "SAP 1"`, `"examName": "<voller Name>"`,
`"topic": "<Modul>"`, `date` = Tag dieser SAP. `exam`, `examName` und `date` sind bei allen
Modulen derselben SAP gleich. Eine neue SAP (z. B. `SAP 2`) entsteht einfach dadurch, dass
ein Modul sie als `exam` einträgt; dann hier in der Tabelle ergänzen.

Ein Modul ist zuerst eine normale Prüfung (`exam` = `topic`). Ist sie geschrieben, wandert es
in seine SAP (im Zweifel fragen, in welche): `exam`, `examName` und `date` setzen, den alten
Tag in `formerDates`. Ändert sich nur der noch bevorstehende SAP-Tag, bei allen Modulen dieser
SAP nur `date` anpassen. Ordnername und Fragen-`id`s bleiben, damit der Fortschritt bleibt.

Dateien und Ordner, die mit `_` oder `.` beginnen, werden ignoriert (gut für Entwürfe).

## Aufbau einer Fragendatei

```json
{
  "chapter": "VL 8 – Epithelgewebe",
  "source": "Skript Teil 1, S. 80–102",
  "questions": [ … ]
}
```

`chapter` und `source` gelten für alle Fragen der Datei (pro Frage überschreibbar).
Statt des Objekts darf die Datei auch direkt eine Liste von Fragen sein.

### Felder, die jede Frage hat

| Feld | Pflicht | Bedeutung |
| --- | --- | --- |
| `id` | ja | Eindeutig **innerhalb des Ordners**, nur `A–Z a–z 0–9 . _ -`. **Nie ändern**, sonst geht der Lernfortschritt der Frage verloren. |
| `type` | ja | `single`, `multiple`, `matching`, `image`, `order`, `flashcard` |
| `question` | ja (außer flashcard) | Fragetext |
| `image` | nein | Bildpfad relativ zum Ordner, z. B. `images/trachea.jpg` (bei jedem Typ möglich) |
| `explanation` | nein | Erklärung, wird nach dem Prüfen gezeigt |
| `source` | nein | Quelle, z. B. Skriptseite |
| `chapter` | nein | Kapitel (sonst aus der Datei) |
| `tags` | nein | Liste von Stichworten |
| `blind` | nein | `true` bei Erkennungsfragen zu Schnittbildern: die ganze Färbe-Info (siehe unten) erscheint erst nach dem Prüfen, damit auch der Name der Färbung die Lösung nicht verrät |
| `marks` | nein | Markierungen ohne Antwort für alle Typen außer `image`: `[{ "n": 1, "x": 22, "y": 40, "ax": 33, "ay": 44 }]` zeigt Nummer (und Pfeil) im Bild, wenn die Frage nach einer „markierten“ Stelle fragt. Koordinaten wie bei `labels` |

Texte erlauben `**fett**`, `*kursiv*`, `^hoch^`, `~tief~` (z. B. `O~2~`, `Ca^2+^`).

### `single` – Single Choice (genau eine richtig)

```json
{
  "id": "epi-ernaehrung",
  "type": "single",
  "question": "Wie werden Epithelien ernährt?",
  "options": [
    { "text": "Durch Diffusion aus dem Bindegewebe", "correct": true },
    { "text": "Über eigene Kapillaren", "explain": "Optional: warum falsch" }
  ],
  "explanation": "Epithelien sind gefäßfrei."
}
```

### `multiple` – Multiple Choice (mindestens eine richtig)

Wie `single`, nur dürfen mehrere Optionen `"correct": true` haben. Gewertet wird
alles oder nichts.

### `matching` – Zuordnung per Drag & Drop

```json
{
  "id": "kollagen-typen",
  "type": "matching",
  "question": "Ordne die Kollagentypen ihrem Vorkommen zu.",
  "pairs": [
    { "left": "Typ I", "right": "Sehne, Knochen" },
    { "left": "Typ II", "right": "Knorpel" }
  ],
  "distractors": ["Optional: falsche Zusatzbegriffe"]
}
```

### `image` – Bildfrage: Nummern/Pfeile auf einem Foto zuordnen

```json
{
  "id": "trachea-strukturen",
  "type": "image",
  "question": "Ordne die markierten Strukturen zu.",
  "image": "images/trachea.jpg",
  "labels": [
    { "n": 1, "x": 7, "y": 37, "ax": 31, "ay": 37, "answer": "Becherzelle" },
    { "n": 2, "x": 64, "y": 46, "answer": "Lamina propria" }
  ],
  "distractors": ["Mikrovilli"]
}
```

- `n` = Nummer, `answer` = richtige Bezeichnung.
- `x`, `y` = Position der Nummer in **Prozent** (0–100) von links bzw. oben.
- `ax`, `ay` = optional: Pfeilspitze in Prozent; dann wird ein Pfeil von der
  Nummer zur Struktur gezeichnet.
- Stehen die Nummern **schon im Foto**, lass `x`/`y` einfach weg.
- Position bestimmen: Bild öffnen, Pixel-Position durch Breite bzw. Höhe teilen, × 100.

### `order` – Reihenfolge

```json
{ "id": "mitose", "type": "order", "question": "Ordne die Phasen.", "items": ["Prophase", "Prometaphase", "Metaphase", "Anaphase", "Telophase"] }
```

`items` in der **richtigen** Reihenfolge angeben, die App mischt sie.

### `flashcard` – Karteikarte (selbst bewertet)

```json
{ "id": "osteon", "type": "flashcard", "front": "Aufbau eines Osteons?", "back": "Speziallamellen um einen Havers-Kanal …", "image": "images/x.jpg", "imageOnBack": true }
```

## Färbe-Info zu Schnittbildern (`stains.json`)

Liegt im Ordner eine `stains.json`, zeigt die App auf jedem dort eingetragenen
Bild ein kleines Info-Symbol. Ein Klick erklärt die Färbung und warum die
Strukturen in genau diesem Bild so gefärbt sind. Der Eintrag gilt für alle
Fragen, die das Bild verwenden.

```json
{
  "stains": {
    "he": { "name": "Hämatoxylin-Eosin (HE)", "text": "Allgemeine Erklärung der Färbung …" }
  },
  "images": {
    "images/ds-sehne-detail.jpg": { "stain": "he", "note": "Warum die Strukturen in diesem Bild so aussehen …" }
  }
}
```

- `stains` = jede Färbung einmal: `name` und allgemeiner `text` (verrät kein Gewebe).
- `images` = pro Bildpfad die Färbung (`stain` = Schlüssel aus `stains`) und eine
  bildbezogene `note`. Optional `omero`: https-Link auf den ganzen digitalen Schnitt in OMERO;
  die App zeigt dann bei Hover über dem Bild einen kleinen Link-Knopf. Die `note` darf das Gewebe und die Strukturen nennen: sie
  erscheint immer erst nach dem Prüfen. Vorher zeigt die Info nur Name und
  allgemeinen Text der Färbung, bei Fragen mit `"blind": true` gar nichts.
- `"blind": true` gehört an jede Frage, bei der schon die Färbung die Lösung
  verrät (Gewebe oder Organ erkennen, Fragen nach der Färbung selbst).
- **Jedes neue Schnittbild bekommt einen Eintrag.** Die Färbung muss zum Präparat
  stimmen (Objektträger-Etikett bzw. Name des digitalen Schnitts).

## Lernunterlagen

Markdown-Dateien in `notes/` erscheinen im Thema unter „Lernunterlagen“. Die erste
`# Überschrift` ist der Titel. Bilder relativ zur Datei: `![](../images/x.jpg)`.

## Regeln für gute Fragen

- Fakten nur aus den Unterlagen des Studierenden, Quelle in `source` angeben.
- Eine Frage prüft einen Gedanken. Lieber mehrere kurze Fragen.
- Falsche Optionen plausibel machen, `explain` nutzen, um Verwechslungen zu klären.
- **Die richtige Option darf nicht durch ihre Form auffallen.** Alle Optionen haben
  gleiche Länge, gleichen Satzbau und gleich viele Details. Die richtige ist nicht
  regelmäßig die längste und nicht die einzige mit Klammer, Beispiel oder Zahl.
  Zusatzdetails gehören in die `explanation`. Bei `multiple` gibt es immer auch
  falsche Optionen, und keine davon ist absurd.
- Bei Bildern nie den Antworttext im Bild lassen (Beschriftungen wegschneiden).
- IDs mit Kapitelpräfix vergeben (`epi-…`, `bgw-…`), nie wiederverwenden.

### Fragen zu Schnittbildern

- **Vorher wenig, nachher viel.** Der Fragetext nennt weder Organ noch Gewebe,
  Präparat, Vergrößerung oder Färbung (also nicht „Trachea, starke Vergrößerung
  (JKU 65, Azan): …“, sondern „Ordne die markierten Strukturen zu.“). Dazu
  `"blind": true`.
- Die `explanation` trägt alles nach, in Absätzen (Leerzeile = `\n\n`, neue
  Zeile = `\n`):
  1. `**Präparat:**` was es ist (Organ, Schnitt, Färbung, Vergrößerung).
  2. `**Woran du es erkennst:**` die Merkmale, an denen man Gewebe bzw. Organ
     erkennt, und wovon man es abgrenzt.
  3. Bei Bildfragen `**Woran du die markierten Strukturen erkennst:**` mit einer
     Zeile pro Nummer: `**1 Kinozilien:** Feiner, heller Saum …`.
  4. `**Hintergrund:**` die Fakten aus dem Skript.
- Fragt eine Auswahl- oder Zuordnungsfrage nach einer bestimmten Stelle, zeig
  sie mit `marks` und schreib „die markierte Struktur“.

## Wie das Timing funktioniert (Kurzfassung)

Bewertung wie in Anki: **Nochmal / Schlecht / Gut / Einfach**. Neue Karten
durchlaufen Lernschritte (1 und 10 Min), danach wachsen die Intervalle mit dem
Ease-Faktor (SM-2). Zusätzlich gilt pro Thema:

- Kein Intervall springt über den Prüfungstag. Jedes Intervall ist höchstens 60 %
  der verbleibenden Tage, so werden die Wiederholungen vor der Prüfung dichter
  und die letzte liegt am Tag davor.
- Ausnahme „gelernt“: Eine Karte darf den Endspurt überspringen und bekommt ihr
  normales Anki-Intervall (kommt dann erst nach der Prüfung), wenn sie
  mindestens 3-mal in Folge mit Gut/Einfach beantwortet wurde (Schlecht oder
  Nochmal setzt das zurück), das normale Intervall mindestens 21 Tage ist und
  die erwartete Erinnerung am Prüfungstag mindestens 95 % beträgt (Intervall
  etwa 2,1-mal so lang wie die Tage bis zur Prüfung). Schwache Karten kommen
  weiter bis zum Tag vor der Prüfung.
- Neue Karten werden so verteilt, dass alle spätestens 3 Tage vor der Prüfung
  einmal gesehen wurden (mindestens 10, höchstens 200 pro Tag und Thema).
- Nach dem Prüfungstag läuft das Thema wie normales Anki weiter.

Code: `src/core/scheduler.js` (rein, ohne I/O, getestet mit `npm test`).

## Projektstruktur für Code-Änderungen

```
src/core/        Scheduler + Validierung (plattformunabhängig, für spätere native Apps)
src/server/      Node-Server ohne Abhängigkeiten: Laden der Ordner, Fortschritt, API
public/          Web-App (Vanilla JS, ES-Module, kein Build-Schritt)
exams/           Inhalte
scripts/         validate, new-exam
test/            node --test
```

Nach Code-Änderungen: `npm test` und `npm run validate`.
