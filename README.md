# Exam #N4: "riepilogo annuale"

## Student: s334020 Mastroianni Bianca

## React Client Application Routes


- Route `/`: Home page. Mostra i wrap pubblici. Se l’utente è autenticato carica anche i wrap privati dell’utente e permette di accedere alla creazione di un nuovo wrap, sia da un wrap già esistente che non.
- Route `/login`: Pagina di login (username + password). Dopo il login reindirizza a `/`.
- Route `/wraps/:id`: Pagina viewer. Mostra un wrap come slideshow. I wrap pubblici sono visibili a tutti; i wrap privati solo al proprietario.
- Route `/create`: Protetta. Creazione di un nuovo wrap (scelta tema/template/sfondo e inserimento testi). Se non autenticato, redirect a `/login`.
- Route `/create-from-wrap/:id`: Protetta. Creazione di un nuovo wrap “derivato” a partire da un wrap esistente. Se non autenticato, redirect a `/login`.



## API Server

## Static APIs
- GET `/images/:filename`
  - **Request Parameters**: filename.
  - **Response Body**: immagine richiesta in formato jpg.te
  - **Description**: Sono le immagini statiche (background) dal server e sono richieste tramite il loro filename.
  - **HTTP Status**: 200 OK se esiste, altrimenti `404 Not Found`.

### Authentication APIs

- POST `/api/sessions` 
  - **Request Body:** oggetto JSON contenente le credenziali dell'utente (`username` e `password`).
  - **Response Body:** oggetto JSON con le informazioni dell'utente autenticato, inclusi `id`, `username`, `name` e un cookie di sessione.
  - **Description:** Questa API  effettua il login tramite Passport LocalStrategy.  Se le credenziali sono corrette, viene restituito un cookie di sessione che deve essere utilizzato per le richieste successive, oltre che alle informazioni sull'utente registrato.
  - **HTTP Status:** `201 Created` se l'autenticazione ha successo, altrimenti `401 Unauthorized`.

- GET `/api/sessions/current`
  - **Request Headers:**  `Cookie` (cookie di sessione)
  - **Response Body:** oggetto JSON con username e password dell'utente autenticato 
  - **Description:** Questa API consente di recuperare le informazioni dell'utente attualmente autenticato.
  - **HTTP Status:**  `200` OK se autenticato, `401` Unauthorized altrimenti

- DELETE `/api/sessions/current`
  - **Request Headers:** `Cookie` (cookie di sessione)
  - **Description:** Questo endpoint consente di disconnettere l'utente eliminando la sessione attualmente attiva.
  - **HTTP Status:** `204 No Content` se la disconnessione ha successo.


### APIs Temi / Template / Background
- GET `/api/themes`
  - **Response body:**  array di oggetti JSON, ciascuno rappresenta un tema disponibile con:
  - `id`: identificativo del tema
  - `name`: nome del tema
  - **Description:** questa API restituisce tutti i temi disponibili nel database. Viene usata nel flusso di creazione per permettere all’utente di scegliere l’argomento del wrap.
  - **HTTP Status:**  `200 OK` se i temi sono stati recuperati correttamente.

- GET `/api/templates?themeId=:themeId`
  - **Request Query :** themeId (ID del tema selezionato)
  - **Response body:**  array di template associati a quel tema, ciascuno con:
  - `id`: identificativo del template
  - `themeId`: riferito al tema
  - `title`: titolo del template (nome del modello)
  - `description`: descrizione del template (spiega che tipo di wrap genera)
  - **Description:** questa API serve per ottenere i template di un determinato tema. L’utente sceglie un template e il client carica poi le pagine predefinite del template per inizializzare il wrap (minimo 3 pagine).
  - **HTTP Status:**  `200 OK` se il tema esiste e i template sono stati recuperati, `400 Bad Request` se manca il parametro themeId

- GET `/api/templates/:id/pages`
  - **Request Parameters :** id (templateId)
  - **Response body:**  array di pagine del template, ordinate per pageIndex. Ogni pagina contiene:
  - `id`: identificativo della pagina template
  - `templateId`: riferito al template
  - `pageIndex`: indice della pagina (0, 1, 2, …)
  - `backgroundId`:background predefinito per quella pagina
  - `t1`, `t2`, `t3`: testi di esempio o placeholder (possono essere null)
  - **Description:** questa API restituisce la struttura del template, ovvero le pagine che il client usa per creare la bozza iniziale del nuovo wrap. Le pagine forniscono un background iniziale e testi suggeriti, che l’utente può poi modificare.
  - **HTTP Status:**  `200 OK` se le pagine sono state recuperate con successo.

- GET `/api/backgrounds?themeId=:themeId`
  - **Request Query :** themeId (ID del tema selezionato)
  - **Response body:**  array di background disponibili per quel tema, ciascuno con:
  - `id`: identificativo del background
  - `themeId`: riferimento al tema
  - `imageKey`: filename dell’immagine (da usare con /images/:filename)
  - `fieldsCount`: numero di campi di testo previsti (1, 2 o 3)
  - `LayoutKey`: chiave che definisce la posizione/stile dei testi sull’immagine (layout predefinito)
  - **Description:** questa API permette al client di mostrare la “libreria” di background del tema selezionato. Quando l’utente modifica una pagina, sceglie un background e il numero di campi di testo visibili dipende da fieldsCount (in modo coerente con il layout).
  - **HTTP Status:**  `200 OK` se i background sono stati recuperati correttamente,  `400 Bad Request` se manca il parametro themeId



### APIs WRAPS

- GET `/api/wraps/public`
  - **Response body:**  array di wrap pubblici, ciascuno con metadati principali come:
  - `id`: identificativo del wrap
  - `authorId`: ID autore
  - `authorName`: nome autore
  - `ThemeId`: tema del wrap
  - `Title`: titolo del wrap
  - `Visibility`: visibilità
  - eventuali campi `derived-from` (se il wrap è stato creato a partire da un altro wrap)
  - **Description:** questa API restituisce tutti i wrap pubblici presenti nel database. È usata nella home page per mostrare l’elenco dei wrap che chiunque può visualizzare.
  - **HTTP Status:**  `200 OK` se i wrap sono stati recuperati correttamente.

- GET `/api/wraps/private`
  - **Request Headers:** `Cookie` (cookie di sessione)
  - **Response body:**  array di wrap privati creati dall’utente autenticato, con struttura simile ai wrap pubblici ma `visibility: "private"`
  - eventuali campi `derived-from` (se il wrap è stato creato a partire da un altro wrap)
  - **Description:** endpoint protetto. Permette a un utente loggato di vedere solo i propri wrap privati (non visibili agli altri). È usato nella home page quando `loggedIn=true`.
  - **HTTP Status:**  `200 OK` se l’utente è autenticato, altrimenti `401 Unauthorized`

- GET `/api/wraps/:id`
  - **Request Parameters:** `id` (wrapId)
  - **Response Body:** oggetto JSON con:
    - `wrap`: metadati del wrap (titolo, autore, visibilità, tema, derived-from, ecc.)
    - `pages`: array di pagine ordinate per `pageIndex`, dove ogni pagina include testi (`t1`, `t2`, `t3`) e informazioni del background (`imageKey`, `fieldsCount`, `layoutKey`)
  - **Description:** API usata dal viewer per recuperare un wrap completo e mostrarlo in formato slideshow. Se il wrap è pubblico è visibile a tutti; se è privato è visibile solo al proprietario autenticato.
  - **HTTP Status:** `200 OK` se accessibile, `404 Not Found` se non esiste, `403 Forbidden` se è privato e l’utente non è il proprietario.

  ```js
  {
    "wrap": {
      "id": 1,
      "authorId": 1,
      "authorName": "Bianca Mastroianni",
      "themeId": 1,
      "title": "Il mio anno in Viaggi 2025",
      "visibility": "public",
      "derivedFromWrapId": null,
      "derivedFromTitle": null,
      "derivedFromAuthorName": null,
      "createdAt": "2025-12-30 08:51:15"
    },
    "pages": [
      {
        "id": 1,
        "wrapId": 1,
        "pageIndex": 0,
        "backgroundId": 1,
        "t1": "Mezzo più usato: treno!",
        "t2": null,
        "t3": null,
        "imageKey": "viaggi_1_01.jpg",
        "fieldsCount": 1,
        "layoutKey": "one_center"
      }
    ]
  }


- POST `/api/wraps`
  - **Request Headers:** `Cookie` (cookie di sessione)
  - **Request body:**  oggetto JSON contenente i dati del wrap e l’array delle pagine, ad esempio:
  - `themeId`: tema scelto
  - `title`: titolo del wrap
  - eventuali campi `derived-from` (se il wrap è stato creato a partire da un altro wrap)
  - `pages`: array di pagine, ognuna con pageIndex, backgroundId e testi t1/t2/t3
  - **Response body:** oggetto JSON
  - **Description:** endpoint protetto per creare un nuovo wrap. Il server valida i dati (ad esempio impone almeno 3 pagine) e verifica che i background scelti appartengano al tema selezionato, così da garantire coerenza. Inserisce wrap e pagine in transazione nel database.
  - **HTTP Status:**  `201` Created se il wrap è stato creato correttamente, `401 Unauthorized` se l’utente non è autenticato, `400/422 `per errori di validazione.




## Database Tables


- Tabella `users`: contiene gli utenti registrati e i dati necessari all’autenticazione
  - `id`: auto-incrementale
  - `username`: username dell’utente (univoco)
  - `name`: nome visualizzato nell’app 
  - `hash`: hash della password 
  - `salt`: salt della password 

- Tabella `themes`: contiene i temi disponibili
  - `id`: auto-incrementale
  - `name`: nome del tema

- Tabella `templates`: contiene i template (modelli) associati a un tema
  - `id`: auto-incrementale
  - `themeId`: riferimento al tema (`themes.id`)
  - `title`: titolo del template
  - `description`: descrizione del template


- Tabella `template_pages`: contiene le pagine che compongono ciascun template, definisce una sequenza di pagine “di partenza” per un template, 
che l’utente può poi modificare quando crea un wrap
  - `id`:auto-incrementale
  - `templateId`: riferimento al template (`templates.id`).
  - `pageIndex`: indice della pagina (0, 1, 2, …)
  - `backgroundId`: background predefinito della pagina (`backgrounds.id`)
  - `t1`, `t2`, `t3`: testi di esempio/placeholder (possono essere `NULL`)


- Tabella `backgrounds`: contiene i background disponibili per ciascun tema, con regole di layout
  - `id`:auto-incrementale
  - `themeId`: riferimento al tema (`themes.id`)
  - `imageKey`: filename dell’immagine da caricare via `/images/:filename`
  - `fieldsCount`: numero di campi testo previsti per quel background (1, 2 o 3)
  - `layoutKey`: chiave che definisce la posizione del testo sull’immagine (layout predefinito)

- Tabella `wraps`: contiene i wrap creati dagli utenti (pubblici o privati)
  - `id`:  auto-incrementale
  - `authorId`: riferimento all’autore (`users.id`)
  - `themeId`: riferimento al tema (`themes.id`)
  - `title`: titolo del wrap
  - `visibility`: visibilità del wrap (`public` oppure `private`)
  - `createdAt`: data/ora di creazione
  - `derivedFromWrapId`:  id del wrap di origine, se il wrap è stato creato “a partire da” un altro wrap
  - `derivedFromTitle`:  titolo del wrap di origine 
  - `derivedFromAuthorName`:  nome autore del wrap di origine

- Tabella `wrap_pages`: contiene le pagine effettive dei wrap e memorizza la sequenza di pagine che viene mostrata in slideshow (background + testi)
  - `id`: auto-incrementale
  - `wrapId`: riferimento al wrap (`wraps.id`)
  - `pageIndex`: indice della pagina (0, 1, 2, …) 
  - `backgroundId`: background usato nella pagina (`backgrounds.id`)
  - `t1`, `t2`, `t3`: testi inseriti dall’utente




## Main React Components

- `HomePage` (in `HomePage.jsx`): pagina principale dell’app.
  - Carica e mostra l’elenco dei **wrap pubblici** recuperati dal server.
  - Se l’utente è autenticato, carica anche i **wrap privati** dell’utente e mostra le azioni disponibili per iniziare la creazione di un nuovo wrap.
  - Ogni wrap presente è cliccabile e apre la pagina di visualizzazione (`/wraps/:id`).

- `LoginPage` (in `LoginPage.jsx`): pagina di autenticazione.
  - Contiene un form per inserire username e password.
  - In caso di credenziali errate mostra un messaggio di errore.
  - In caso di login corretto, aggiorna lo stato di autenticazione nell’app e reindirizza alla home.

- `WrapViewer` (in `WrapViewer.jsx`): componente di visualizzazione di un wrap.
  - Recupera dal server i dati del wrap e le sue pagine e le mostra in modalità slideshow con un carosello.
  - Visualizza per ogni pagina il background e l’overlay dei testi, rispettando le regole di layout (`layoutKey`) e numero campi (`fieldsCount`).
  - Offre la possibilità di avviare la creazione di un nuovo wrap a partire da quello visualizzato.

- `NewWrapPage` (in `NewWrapPage.jsx`): pagina/editor per creare un wrap “da template”.
  - Permette di scegliere un tema e un template, poi inizializza la lista di pagine (minimo 3) con background e testi iniziali.
  - Per ogni pagina consente di cambiare background e compilare i campi di testo previsti da `fieldsCount`.
  - Gestisce la visibilità finale del wrap (pubblico/privato) e invia al server il payload completo tramite `POST /api/wraps`.

- `CreateFromWrapPage` (in `CreateFromWrapPage.jsx`): pagina/editor per creare un wrap “derivato”.
  - Recupera un wrap pubblico di origine, precompila pagine e metadati “derived-from” (titolo e autore del wrap sorgente).
  - Consente all’utente di modificare background e testi come in un normale editor.
  - Al salvataggio crea un nuovo wrap dell’utente tramite `POST /api/wraps`, mantenendo la provenienza “derived-from”.


## Screenshots

![Riepilogo](./images/riepilogo.png)

![Crea Wrap](./images/creaWrap.png)

## Users Credentials

- username: `bianca200107`, password: `password`
- username: `mario99`, password: `password` 
- username: `lucaverdi44`, password: `password` 