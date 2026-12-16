<div align="center">

# 💡 Ideenpool

**Ein kollaborativer Ideenpool für Design-Teams.**
Ideen sammeln, mit Stickern bewerten, die besten zu Tickets machen und abarbeiten, alles live mit dem ganzen Team.

![Nuxt](https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white)
![Hono](https://img.shields.io/badge/Hono-API-E36002?logo=hono&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)
![WebSocket](https://img.shields.io/badge/WebSocket-live-010101?logo=socketdotio&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)

*Endprojekt im Kurs Computational Thinking 4, HfG Schwäbisch Gmünd*

</div>

---

## Inhalt

- [Die Idee](#-die-idee)
- [So funktioniert's](#-so-funktionierts)
- [Systemarchitektur](#-systemarchitektur)
- [Die sechs Patterns](#-die-sechs-patterns)
  - [1. Datenmodell & State](#1-datenmodell--state)
  - [2. Client & Server](#2-client--server)
  - [3. Persistenz](#3-persistenz)
  - [4. Authentifizierung](#4-authentifizierung)
  - [5. Autorisierung](#5-autorisierung)
  - [6. Echtzeit](#6-echtzeit)
- [Technische Hürden](#-technische-hürden)
- [Projektstruktur](#-projektstruktur)
- [Lokal starten](#-lokal-starten)

---

## 🎯 Die Idee

In Design-Teams gehen gute Ideen oft verloren: Sie stehen in einem Chat, auf einem Post-it oder nur im Kopf. Der **Ideenpool** ist ein gemeinsames, unendliches Board, auf dem das ganze Team gleichzeitig arbeitet:

| | Schritt | Wer |
|---|---|---|
| 📝 | **Sammeln:** Ideen als Post-its auf das Board kleben | alle |
| 👍 | **Bewerten:** Sticker (👍 ❤️ 🔥) auf Ideen verteilen, maximal 5 pro Person und Board | alle |
| 🎫 | **Umwandeln:** Eine Idee mit viel Zuspruch wird zum Ticket | Lead |
| ✋ | **Übernehmen:** Ein offenes Ticket picken, es gehört dann dir | alle |
| ✅ | **Erledigen:** Das Ticket auf „Fertig“ setzen | wer es übernommen hat |

Das Projekt baut auf dem Miro-Klon aus der Vorlesung auf (Board, Post-its, Login, Live-Cursor). Neu sind Sticker, Tickets, Rollen, die Ticket-Liste, „Meine Aufgaben“ und die Regeln, wer was darf.

---

## 🔄 So funktioniert's

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Idee: Post-it anlegen
    Idee --> Idee: Sticker kleben
    Idee --> Offen: Lead macht Ticket daraus
    Offen --> InArbeit: jemand übernimmt
    InArbeit --> Offen: abgeben
    InArbeit --> Fertig: als fertig markieren
    Fertig --> InArbeit: wieder öffnen
    Fertig --> Offen: abgeben
    InArbeit: In Arbeit
```

---

## 🏗 Systemarchitektur

Drei Teile: das **Frontend** im Browser, das **Backend** als einziger Ansprechpartner, und die **Datenbank**, an die nur das Backend herankommt.

```mermaid
flowchart LR
    subgraph Browser["🖥 Browser (Nuxt / Vue)"]
        UI["Seiten & Komponenten<br/>Board, TicketCard, StickerRow"]
        State["Board-State<br/>useBoard · apply()"]
        UI <--> State
    end

    subgraph Backend["⚙️ Backend (Hono auf Node.js)"]
        MW["Middleware<br/>requireLogin · requireBoardMember · requireLead"]
        REST["REST-Routen<br/>/boards · /tickets · /auth"]
        Live["WebSocket-Räume<br/>live.ts · live-tickets.ts"]
        Rules["Regeln<br/>rules.ts"]
        Store["Datenzugriff<br/>storage.ts · storage-tickets.ts"]
        MW --> REST
        MW --> Live
        Live --> Rules
        REST --> Store
        Live --> Store
    end

    DB[("🗄 Supabase<br/>PostgreSQL")]
    Google["🔑 Google<br/>(OAuth über Supabase)"]

    State -- "HTTP / REST<br/>(JSON + Cookies)" --> MW
    State <-- "WebSocket<br/>(Commands)" --> Live
    Store -- "Data API<br/>(Secret Key)" --> DB
    REST -. Login .-> Google
```

**Wie die Daten fließen:**

1. **Laden:** Beim Öffnen eines Boards holt das Frontend per REST alle Objekte (`GET /boards/:id/objects`).
2. **Ändern:** Jede Änderung ist ein kleiner **Command** (`create`, `update`, `sticker`, `claim` …), der über den WebSocket zum Server geht.
3. **Verteilen:** Der Server prüft den Command, schickt ihn an alle anderen im selben Board und speichert ihn in der Datenbank.
4. **Anwenden:** Jeder Browser wendet den Command mit derselben Funktion `apply()` auf seinen State an, und Vue zeichnet neu.

---

## 🧩 Die sechs Patterns

### 1. Datenmodell & State

> **Welche Objekte gibt es, und wie hängen sie zusammen?**

```mermaid
classDiagram
    direction LR
    class CanvasObject {
        id, type
        x, y, width, height
    }
    class TextObject {
        text, fontSize, bold
    }
    class StickyNote {
        type: 'sticky-note'
        color
        stickers[]
    }
    class Ticket {
        type: 'ticket'
        status: open | doing | done
        assigneeId
        stickers[]
    }
    class PlainText {
        type: 'text'
    }
    class Circle {
        type: 'circle'
        color
    }
    class Sticker {
        userId
        emoji
    }

    CanvasObject <|-- TextObject
    CanvasObject <|-- Circle
    TextObject <|-- StickyNote
    TextObject <|-- PlainText
    TextObject <|-- Ticket
    StickyNote "1" o-- "*" Sticker
    Ticket "1" o-- "*" Sticker
```

- **Board** hat viele **Objekte**, jedes Objekt gehört zu genau einem Board.
- **Board ↔ User** ist n:m (über `board_members`), mit einer **Rolle** pro Mitgliedschaft (`lead` oder `member`).
- Eine **Idee** ist ein Post-it (`StickyNote`). Wird sie zum **Ticket**, bleibt es *dasselbe Objekt* (gleiche id, gleiche Position): nur `type` wird zu `ticket`, und `status` kommt dazu.
- Ein **Sticker** gehört zu einem Objekt und einer Person (`userId` + `emoji`).

**State:** Im Frontend gibt es genau eine Quelle der Wahrheit, die Liste `objects` in [`useBoard.ts`](frontend/app/composables/useBoard.ts). Komponenten lesen sie nur. Jede Änderung läuft als Command durch **eine** Funktion:

```ts
// frontend/app/composables/useBoard.ts
function apply(command: ObjectCommand) {
  if (command.type === 'create') objects.value = [...objects.value, command.object]
  if (command.type === 'update') objects.value = objects.value.map(o => o.id === command.id ? { ...o, ...command.changes } : o)
  if (command.type === 'delete') objects.value = objects.value.filter(o => o.id !== command.id)
}
```

| Command | Was er tut | Wer wendet ihn an |
|---|---|---|
| `create` / `update` / `delete` | Objekt anlegen, verschieben, Text ändern, löschen | **sofort** im eigenen Browser (optimistisch), dann beim Rest |
| `sticker` | Sticker kleben oder wieder abziehen | erst, wenn der **Server** zugestimmt hat |
| `promote` | Idee → Ticket | erst nach Server-OK |
| `claim` / `release` | Ticket übernehmen / abgeben | erst nach Server-OK |
| `status` | Ticket auf „In Arbeit“ oder „Fertig“ | erst nach Server-OK |

Warum zwei Arten? Beim Verschieben ist es egal, wer „gewinnt“, es soll sich nur flüssig anfühlen. Bei „Übernehmen“ darf es **nur einen Gewinner** geben, also entscheidet der Server (siehe [Echtzeit](#6-echtzeit)).

---

### 2. Client & Server

> **Welche Routen hat eure API?**

Frontend (Nuxt, Port 3000) und Backend (Hono, Port 3001) reden über **REST** mit JSON. Die Login-Cookies gehen bei jedem Request mit (`credentials: 'include'`).

| Methode | Route | Zweck | Wer darf |
|---|---|---|---|
| `GET` | `/auth/login` | Login mit Google starten | alle |
| `GET` | `/auth/callback` | Google schickt den Browser zurück | alle |
| `GET` | `/auth/me` | Wer bin ich? | eingeloggt |
| `POST` | `/auth/logout` | Abmelden | eingeloggt |
| `GET` | `/boards` | Meine Boards (mit Mitgliedern und Rollen) | eingeloggt |
| `POST` | `/boards` | Neues Board, ich werde Lead | eingeloggt |
| `GET` | `/boards/:id` | Ein Board | Mitglied |
| `PATCH` | `/boards/:id` | Board umbenennen | **Lead** |
| `DELETE` | `/boards/:id` | Board löschen | **Lead** |
| `POST` | `/boards/:id/members` | Person per E-Mail einladen | **Lead** |
| `PATCH` | `/boards/:id/members/:userId` | Rolle ändern (`lead`/`member`) | **Lead** |
| `GET` | `/boards/:id/objects` | Alle Ideen, Tickets und Sticker | Mitglied |
| `GET` | `/tickets/mine` | Meine Tickets über alle Boards („Meine Aufgaben“) | eingeloggt |
| `GET` | `/boards/:id/live` | WebSocket-Verbindung (siehe Echtzeit) | Mitglied |

Alle Routen lassen sich mit **Bruno** testen: [`bruno/miro-clone-backend/`](bruno/miro-clone-backend).

---

### 3. Persistenz

> **Was wird wo gespeichert?**

| Was | Wo | Wie lange |
|---|---|---|
| Boards, Objekte, Sticker, Mitglieder, Rollen | **Supabase (PostgreSQL)**, Schema in [`backend/schema.sql`](backend/schema.sql) | dauerhaft |
| Login (Access- & Refresh-Token) | **httpOnly-Cookies** im Browser | 1 h / 30 Tage |
| Wer gerade im Board ist, Cursor, Auswahl, Ansicht | **Arbeitsspeicher des Servers** (`rooms` in `live.ts`) | nur solange jemand verbunden ist |
| UI-Zustand (Zoom, ausgewähltes Objekt, Ticket-Liste offen) | **Browser** (Vue-State) | bis zum Neuladen |

```mermaid
erDiagram
    boards ||--o{ objects : "hat"
    boards ||--o{ board_members : "hat"
    profiles ||--o{ board_members : "ist Mitglied"
    objects ||--o{ stickers : "bekommt"
    profiles ||--o{ stickers : "klebt"
    profiles |o--o{ objects : "hat übernommen (assignee_id)"

    boards {
        text id PK
        text name
    }
    objects {
        text id PK
        text board_id FK
        text type
        int x
        int y
        text text
        text status
        uuid assignee_id FK
    }
    profiles {
        uuid id PK
        text email
        text name
    }
    board_members {
        text board_id PK
        uuid user_id PK
        text role
    }
    stickers {
        text object_id PK
        uuid user_id PK
        text emoji PK
        text board_id FK
    }
```

- **Eine Tabelle für alle Objekt-Varianten:** Spalten, die eine Variante nicht hat (z. B. `status` bei einem Post-it), bleiben `null`.
- **Der Primärschlüssel von `stickers`** (`object_id, user_id, emoji`) sorgt dafür, dass niemand dasselbe Emoji zweimal auf eine Idee klebt. Das prüft die Datenbank selbst.
- **Nicht jede Bewegung wird gespeichert:** Beim Ziehen kommt pro Mausbewegung ein Command. Der Server leitet ihn sofort weiter, speichert aber erst, wenn 300 ms lang nichts mehr kam (`SAVE_DELAY` in `live.ts`).
- **Nur das Backend** spricht mit der Datenbank (mit dem Secret Key). Row Level Security ist an und hat keine Policies, also kommt mit dem öffentlichen Key niemand an die Daten.

---

### 4. Authentifizierung

> **Wie weiß der Server, wer ich bin?**

Login mit **Google** über Supabase (OAuth mit PKCE). Danach steckt das Token in einem **httpOnly-Cookie**, das JavaScript im Browser nicht lesen kann.

```mermaid
sequenceDiagram
    autonumber
    actor U as Browser
    participant B as Backend
    participant G as Google (via Supabase)
    U->>B: GET /auth/login
    B-->>U: Redirect zu Google + Cookie code_verifier
    U->>G: Anmelden
    G-->>U: Redirect zu /auth/callback?code=…
    U->>B: GET /auth/callback?code=… (+ code_verifier)
    B->>G: Code gegen Session tauschen
    B-->>U: Cookies access_token + refresh_token (httpOnly)
    Note over U,B: Ab jetzt schickt der Browser die Cookies bei jedem Request mit
    U->>B: GET /boards (Cookie)
    B->>B: requireLogin: Token prüfen → user
```

- [`auth.ts`](backend/src/auth.ts): Login, Callback, `/me`, Logout. `currentUser()` liest das Cookie und fragt Supabase, wem das Token gehört. Ist es abgelaufen, holt der Refresh-Token ein neues.
- Beim Login wird ein **Profil** gespeichert (Name, Bild, E-Mail), damit man Leute per E-Mail einladen kann und ihre Avatare an Tickets sieht.
- Auch der **WebSocket** ist geschützt: Der Verbindungsaufbau ist ein normaler HTTP-Request, also gehen die Cookies mit und die Middleware prüft sie.

---

### 5. Autorisierung

> **Wer darf was, und wo wird es geprüft?**

**Geprüft wird immer im Backend.** Das Frontend blendet Buttons nur aus, damit niemand auf etwas klickt, das sowieso abgelehnt würde. Ein Request aus Bruno würde am Frontend vorbeigehen, deshalb zählt nur der Server.

| Aktion | Wer darf | Wo geprüft |
|---|---|---|
| Irgendeine Board-Route aufrufen | eingeloggt | `requireLogin` (Middleware) |
| Board öffnen, Objekte laden, live verbinden | **Mitglied** des Boards | `requireBoardMember` (Middleware) |
| Board umbenennen/löschen, Leute einladen, Rollen ändern | **Lead** | `requireLead` (Middleware) |
| Ideen, Texte, Formen anlegen, bearbeiten, löschen | Mitglied | `live.ts` |
| Ticket anlegen oder löschen | **Lead** | `canCreateOrDelete` in [`rules.ts`](backend/src/rules.ts) |
| Idee → Ticket | **Lead** | `canPromote` |
| Ticket übernehmen | jedes Mitglied, wenn es noch frei ist | `canClaim` |
| Ticket abgeben | wer es hat, oder ein Lead | `canRelease` |
| Status ändern | **nur wer es hat** | `canSetStatus` |
| Sticker kleben | Mitglied, max. 5 pro Board | `canSticker` + `STICKER_LIMIT` |

Die Middleware läuft wie eine Kette vor der Route:

```mermaid
flowchart LR
    R["Request<br/>PATCH /boards/42"] --> A{"requireLogin<br/>Cookie gültig?"}
    A -- nein --> E1["401"]
    A -- ja --> B{"requireBoardMember<br/>Mitglied von 42?"}
    B -- nein --> E2["404<br/>(verrät nicht, dass es das Board gibt)"]
    B -- ja --> C{"requireLead<br/>Rolle = lead?"}
    C -- nein --> E3["403"]
    C -- ja --> OK["Route läuft ✓"]
```

Für Commands über den WebSocket gibt es keine Middleware pro Nachricht. Dort ruft der Server die Regeln aus `rules.ts` auf. Sagt eine Regel nein, bekommt nur der Absender `{ type: 'rejected', reason }` zurück, sieht den Grund als Hinweis und lädt das Board neu.

---

### 6. Echtzeit

> **Was ist live, und über welches Protokoll?**

**Protokoll: WebSocket** (`@hono/node-ws`). Eine dauerhafte Verbindung pro Browserfenster und Board, über die Client **und** Server jederzeit senden können.

| Live | Gespeichert? |
|---|---|
| Ideen anlegen, verschieben, Text tippen, löschen | ja (Datenbank) |
| Sticker kleben / abziehen | ja |
| Idee → Ticket, Übernehmen, Abgeben, Status | ja |
| Cursor der anderen, wer gerade da ist, Auswahl, „Folgen“ | nein, nur im Arbeitsspeicher |

Nicht live ist die Board-Übersicht: Sie fragt alle 10 Sekunden neu (Polling), weil dort nichts sofort passieren muss. „Meine Aufgaben“ wird beim Öffnen einmal per REST geladen.

**Der Konflikt: Zwei Leute klicken gleichzeitig auf „Übernehmen“.**

```mermaid
sequenceDiagram
    actor A as Anna
    participant S as Server
    participant DB as Datenbank
    actor M as Mia
    A->>S: { type: 'claim', id: 't1' }
    M->>S: { type: 'claim', id: 't1' }
    Note over S: Warteschlange pro Board:<br/>ein Command nach dem anderen
    S->>DB: UPDATE … SET assignee = Anna<br/>WHERE id = 't1' AND assignee IS NULL
    DB-->>S: 1 Zeile geändert ✓
    S-->>A: update { assigneeId: Anna, status: 'doing' }
    S-->>M: update { assigneeId: Anna, status: 'doing' }
    S->>DB: UPDATE … SET assignee = Mia<br/>WHERE id = 't1' AND assignee IS NULL
    DB-->>S: 0 Zeilen (schon vergeben)
    S-->>M: rejected „Jemand anderes war schneller.“
```

Zwei Sicherungen, die zusammenarbeiten ([`live-tickets.ts`](backend/src/live-tickets.ts), [`storage-tickets.ts`](backend/src/storage-tickets.ts)):

1. **Warteschlange pro Board:** Entscheidende Commands laufen auf dem Server nacheinander, nie gleichzeitig.
2. **Bedingtes Update:** Die Datenbank ändert das Ticket nur, wenn `assignee_id` noch leer ist. Die Prüfung und die Änderung passieren in einem Schritt, also kann niemand dazwischenkommen.

Bei normalen Änderungen (verschieben, tippen) gilt dagegen **„last write wins“**: Wer zuletzt schreibt, gewinnt. Damit sich niemand in die Quere kommt, ist ein Objekt, das jemand anderes gerade ausgewählt hat, für alle anderen gesperrt (nur im Frontend).

---

## 🧗 Technische Hürden

Stoff für die Präsentation: Was war schwierig, und wie ist es gelöst?

| Hürde | Lösung |
|---|---|
| **Zwei Leute übernehmen dasselbe Ticket gleichzeitig** | Server entscheidet: Warteschlange pro Board + bedingtes Update in der DB (siehe [Echtzeit](#6-echtzeit)). |
| **Optimistisch oder auf den Server warten?** | Verschieben und Tippen sofort (fühlt sich flüssig an), Sticker und Tickets erst nach Server-OK (muss stimmen). |
| **Das Frontend zeigt etwas, das der Server abgelehnt hat** (z. B. ein Member löscht ein Ticket) | Der Server schickt `rejected`, der Browser zeigt den Grund und lädt das Board neu. |
| **Sticker-Kontingent fair halten** | Limit von 5 pro Person und Board, gezählt in der DB. Doppelte Sticker verhindert der Primärschlüssel. |
| **Idee soll Ticket werden, ohne die Position oder Sticker zu verlieren** | Es bleibt dasselbe Objekt, nur `type` und `status` ändern sich. |
| **Rollen sicher prüfen** | Rolle liegt auf der Mitgliedschaft, wird von `requireBoardMember` einmal geladen und an alle späteren Prüfungen weitergegeben. |
| **Beim Ziehen nicht hunderte DB-Writes** | Weiterleiten sofort, speichern erst nach 300 ms Ruhe. |

---

## 📁 Projektstruktur

```
├── backend/                  Hono-API (Port 3001)
│   ├── schema.sql            Datenbank-Schema (Supabase)
│   └── src/
│       ├── index.ts          Server, CORS, Routen einhängen
│       ├── auth.ts           Google-Login, Cookies
│       ├── middleware.ts     requireLogin, requireBoardMember, requireLead
│       ├── rules.ts          Wer darf was (Ideen, Tickets, Sticker)
│       ├── boards.ts         REST: Boards, Mitglieder, Rollen, Objekte
│       ├── tickets.ts        REST: Meine Aufgaben
│       ├── live.ts           WebSocket-Räume, Cursor, create/update/delete
│       ├── live-tickets.ts   WebSocket: Sticker, Ticket-Commands, Warteschlange
│       ├── storage.ts        Datenbankzugriff: Boards, Objekte, Profile
│       └── storage-tickets.ts Datenbankzugriff: Tickets, Sticker, Rollen
├── frontend/app/             Nuxt-App (Port 3000)
│   ├── pages/                index (Boards), boards/[id] (Board), tasks (Meine Aufgaben)
│   ├── components/           StickyNote, TicketCard, StickerRow, TicketPanel, …
│   ├── composables/          useBoard (State + apply), useTickets, useRole, useLive, …
│   └── types/                Datenmodell (canvas-object.ts, live.ts, board.ts)
└── bruno/                    API-Requests zum Testen
```

---

## 🚀 Lokal starten

**Voraussetzungen:** Node.js, ein Supabase-Projekt mit Google-Login.

1. **Datenbank:** [`backend/schema.sql`](backend/schema.sql) im Supabase SQL Editor ausführen. ⚠️ Das löscht alle bestehenden Boards.
2. **Schlüssel:** `backend/.env.example` nach `backend/.env` kopieren und `SUPABASE_URL` und `SUPABASE_SECRET_KEY` eintragen.
3. **Installieren & starten:**
   ```bash
   npm install
   npm run dev
   ```
4. **Öffnen:** http://localhost:3000, mit Google anmelden, Board anlegen, Teammitglied per E-Mail einladen (die Person muss sich vorher einmal angemeldet haben).

> ⚠️ **Nicht mehr `npm run sync` ausführen.** Das Skript setzt `main` auf den Stand des Kurs-Repos zurück und würde dieses Projekt überschreiben.
