import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { API } from "../API/API.mjs";
import { Container, Row, Col, Card, Button, Form, Alert, Spinner, Badge } from "react-bootstrap";
import { SERVER_URL } from "../API/API.mjs"

export default function CreateFromWrapPage({ loggedIn }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const sourceId = Number(id ?? searchParams.get("id"));

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [themes, setThemes] = useState([]);
  const [themeId, setThemeId] = useState(null);

  const [backgrounds, setBackgrounds] = useState([]);

  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState("private");

  const [derived, setDerived] = useState({
    derivedFromWrapId: null,
    derivedFromTitle: null,
    derivedFromAuthorName: null,
  });

  // pages: [{ pageIndex, backgroundId, imageKey, layoutKey, fieldsCount, t1,t2,t3 }]
  const [pages, setPages] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);

  const [triedSave, setTriedSave] = useState(false);

  const activePage = useMemo(() => pages[activeIdx], [pages, activeIdx]);
  const themeName = useMemo(() => themes.find((t) => t.id === themeId)?.name, [themes, themeId]);

  useEffect(() => {
    if (!loggedIn) {
      navigate("/login");
      return;
    }
    if (!sourceId) {
      setErr("ID wrap sorgente mancante.");
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      setErr("");

      try {
        try {
          const t = await API.getThemes();
          setThemes(t);
        } catch {
        }

        const data = await API.getWrap(sourceId); // { wrap, pages }
        const w = data.wrap;

        const authorNameFallback =
          w.authorName ??
          w.derivedFromAuthorName ??
          (w.authorId ? `utente #${w.authorId}` : "utente");

        setDerived({
          derivedFromWrapId: w.id,
          derivedFromTitle: w.title,
          derivedFromAuthorName: authorNameFallback,
        });

        setThemeId(w.themeId);
        setTitle(`Copia di: ${w.title}`);
        setVisibility("private");


        let bgs = [];
        if (typeof API.getBackgroundsByTheme === "function") {
          bgs = await API.getBackgroundsByTheme(w.themeId);
        } else if (typeof API.getBackgrounds === "function") {
          bgs = await API.getBackgrounds(w.themeId);
        } else {
          throw { error: "Manca API.getBackgroundsByTheme (o API.getBackgrounds)" };
        }
        setBackgrounds(bgs);

  
        // pages from source wrap
        const init = (data.pages ?? [])
          .sort((a, b) => a.pageIndex - b.pageIndex)
          .map((p, i) => ({
            pageIndex: i,
            backgroundId: p.backgroundId,
            imageKey: p.imageKey,
            layoutKey: p.layoutKey,
            fieldsCount: p.fieldsCount ?? 1,
            t1: p.t1 ?? "",
            t2: p.t2 ?? "",
            t3: p.t3 ?? "",
          }));

        
        while (init.length < 3) {
          const base = init[0];
          const bg0 = bgs[0];
          init.push({
            pageIndex: init.length,
            backgroundId: base?.backgroundId ?? bg0?.id,
            imageKey: base?.imageKey ?? bg0?.imageKey,
            layoutKey: base?.layoutKey ?? bg0?.layoutKey,
            fieldsCount: base?.fieldsCount ?? bg0?.fieldsCount ?? 1,
            t1: "",
            t2: "",
            t3: "",
          });
        }

        setPages(init);
        setActiveIdx(0);
      } catch (e) {
        console.error(e);
        setErr(e?.error || "Errore nel caricamento del wrap sorgente");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [loggedIn, navigate, sourceId]);

  const setActiveBackground = (bg) => {
    setPages((ps) =>
      ps.map((p, i) =>
        i === activeIdx
          ? {
              ...p,
              backgroundId: bg.id,
              imageKey: bg.imageKey,
              layoutKey: bg.layoutKey,
              fieldsCount: bg.fieldsCount,
              t2: bg.fieldsCount >= 2 ? p.t2 : "",
              t3: bg.fieldsCount >= 3 ? p.t3 : "",
            }
          : p
      )
    );
  };

  const updateText = (key, value) => {
    setPages((ps) => ps.map((p, i) => (i === activeIdx ? { ...p, [key]: value } : p)));
  };

  const addPage = () => {
    const base = pages[pages.length - 1] ?? {};
    const bg = backgrounds.find((b) => b.id === base.backgroundId) ?? backgrounds[0];

    setPages((ps) => [
      ...ps,
      {
        pageIndex: ps.length,
        backgroundId: bg?.id,
        imageKey: bg?.imageKey,
        layoutKey: bg?.layoutKey,
        fieldsCount: bg?.fieldsCount ?? 1,
        t1: "",
        t2: "",
        t3: "",
      },
    ]);
    setActiveIdx(pages.length);
  };

  const removePage = (idx) => {
    if (pages.length <= 3) return;

    const newLen = pages.length - 1;

    setPages((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((p, i) => ({ ...p, pageIndex: i }))
    );

    setActiveIdx((prevActive) => {
      if (idx === prevActive) return Math.min(prevActive, newLen - 1);
      if (idx < prevActive) return prevActive - 1;
      return prevActive;
    });
  };

  const movePage = (from, to) => {
    if (to < 0 || to >= pages.length) return;

    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy.map((p, i) => ({ ...p, pageIndex: i }));
    });

    setActiveIdx((curr) => {
      if (curr === from) return to;
      if (from < curr && to >= curr) return curr - 1;
      if (from > curr && to <= curr) return curr + 1;
      return curr;
    });
  };

  const hasAtLeastOneText = (p) => {
    const t1 = (p.t1 ?? "").trim();
    const t2 = (p.t2 ?? "").trim();
    const t3 = (p.t3 ?? "").trim();

    if (p.fieldsCount >= 3) return !!(t1 || t2 || t3);
    if (p.fieldsCount === 2) return !!(t1 || t2);
    return !!t1;
  };

  const invalidPageIndexes = pages
    .map((p, i) => (hasAtLeastOneText(p) ? null : i))
    .filter((x) => x !== null);

  const invalidText = invalidPageIndexes.length > 0;

  const canSubmit =
    !!themeId &&
    title.trim().length > 0 &&
    pages.length >= 3 &&
    pages.every((p) => p.backgroundId && p.imageKey);

  // disable save if triedSave + invalidText to avoid repeated clicks
  const canClickSave = canSubmit && !(triedSave && invalidText) && !loading;

  const save = async () => {
    setErr("");
    setTriedSave(true);

    if (!canSubmit) return;

    if (invalidText) {
      setErr(
        `Compila almeno un campo di testo per ogni pagina. Pagine incomplete: ${invalidPageIndexes
          .map((i) => i + 1)
          .join(", ")}.`
      );
      return;
    }

    try {
      const payload = {
        themeId,
        title: title.trim(),
        visibility,


        ...derived,

        pages: pages.map((p) => ({
          pageIndex: p.pageIndex,
          backgroundId: p.backgroundId,
          t1: (p.t1 ?? "").trim() || null,
          t2: (p.t2 ?? "").trim() || null,
          t3: (p.t3 ?? "").trim() || null,
        })),
      };

      const res = await API.createWrap(payload); // { id }
      navigate(`/wraps/${res.id}`);
    } catch (e) {
      console.error(e);
      setErr(e?.error || "Errore nel salvataggio del wrap");
    }
  };

  if (loading && pages.length === 0) {
    return (
      <Container className="mt-4">
        <Spinner />
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h2 className="mb-0">
          Crea wrap a partire da quello di <strong>{derived.derivedFromAuthorName}</strong>
        </h2>
        {themeName && <Badge bg="secondary">Tema: {themeName}</Badge>}
      </div>

      <div className="text-muted mb-3">
        Wrap sorgente: <strong>{derived.derivedFromTitle}</strong>
      </div>

      {err && <Alert variant="danger">{err}</Alert>}

      {triedSave && invalidText && (
        <Alert variant="warning">
          Non puoi salvare finché non compili almeno <strong>un</strong> campo di testo per ogni pagina.
          Pagine incomplete: <strong>{invalidPageIndexes.map((i) => i + 1).join(", ")}</strong>
        </Alert>
      )}

      <Card className="mb-3">
        <Card.Body>
          <Row className="g-3">
            <Col md={8}>
              <Form.Label>Titolo wrap</Form.Label>
              <Form.Control value={title} onChange={(e) => setTitle(e.target.value)} />
            </Col>

            <Col md={4}>
              <Form.Label>Visibilità</Form.Label>
              <Form.Select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="private">Privato</option>
                <option value="public">Pubblico</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {pages.length > 0 && (
        <Row className="g-3">
          {/* Left: page list */}
          <Col md={3}>
            <Card className="mb-3">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <strong>Pagine</strong>
                  <Button size="sm" variant="outline-primary" onClick={addPage}>
                    + Pagina
                  </Button>
                </div>

                {pages.map((p, i) => {
                  const url = p.imageKey ? `${SERVER_URL}/images/${p.imageKey}` : "";
                  const invalid = triedSave && !hasAtLeastOneText(p);

                  return (
                    <div
                      key={i}
                      onClick={() => setActiveIdx(i)}
                      style={{
                        cursor: "pointer",
                        border:
                          i === activeIdx
                            ? "2px solid #0d6efd"
                            : invalid
                            ? "2px solid #dc3545"
                            : "1px solid #ddd",
                        borderRadius: 8,
                        padding: 8,
                        marginBottom: 8,
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          Pagina {i + 1}{" "}
                          {invalid && <small className="text-danger ms-1">testo mancante</small>}
                        </div>

                        <div className="d-flex align-items-center gap-2">
                          <small className="text-muted">{p.fieldsCount} campi</small>

                          <Button
                            size="sm"
                            variant="outline-secondary"
                            disabled={i === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              movePage(i, i - 1);
                            }}
                          >
                            ↑
                          </Button>

                          <Button
                            size="sm"
                            variant="outline-secondary"
                            disabled={i === pages.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              movePage(i, i + 1);
                            }}
                          >
                            ↓
                          </Button>

                          {pages.length > 3 && (
                            <Button
                              size="sm"
                              variant="outline-danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                removePage(i);
                              }}
                            >
                              Elimina
                            </Button>
                          )}
                        </div>
                      </div>

                      {url && (
                        <img
                          src={url}
                          alt={`thumb-${i}`}
                          style={{ width: "100%", borderRadius: 6, marginTop: 6 }}
                        />
                      )}
                    </div>
                  );
                })}
              </Card.Body>
            </Card>
          </Col>

          {/* EDITOR */}
          <Col md={9}>
            <Card className="mb-3">
              <Card.Body>
                <h5 className="mb-3">Modifica pagina {activeIdx + 1}</h5>

               
                <div className="wrap-card-wrapper mb-3">
                  <Card className="bg-dark text-white wrap-card">
                    <div className="wrap-media">
                      <Card.Img
                        src={`${SERVER_URL}/images/${activePage?.imageKey}`}
                        alt={`slide-${activeIdx + 1}`}
                        className="wrap-img"
                      />
                      <Card.ImgOverlay className={`wrap-overlay layout-${activePage?.layoutKey}`}>
                        <div className="wrap-textbox">
                          {activePage?.t1 && <h2 className="mb-2">{activePage.t1}</h2>}
                          {activePage?.t2 && <h5 className="mb-2">{activePage.t2}</h5>}
                          {activePage?.t3 && <p className="mb-0">{activePage.t3}</p>}
                        </div>
                      </Card.ImgOverlay>
                    </div>
                  </Card>
                </div>

                {/* Text fields */}
                {activePage && (
                  <Row className="g-2">
                    <Col md={12}>
                      <Form.Label>Testo 1</Form.Label>
                      <Form.Control
                        value={activePage.t1 ?? ""}
                        onChange={(e) => updateText("t1", e.target.value)}
                        placeholder="Inserisci testo 1..."
                      />
                    </Col>

                    {activePage.fieldsCount >= 2 && (
                      <Col md={12}>
                        <Form.Label>Testo 2</Form.Label>
                        <Form.Control
                          value={activePage.t2 ?? ""}
                          onChange={(e) => updateText("t2", e.target.value)}
                          placeholder="Inserisci testo 2..."
                        />
                      </Col>
                    )}

                    {activePage.fieldsCount >= 3 && (
                      <Col md={12}>
                        <Form.Label>Testo 3</Form.Label>
                        <Form.Control
                          value={activePage.t3 ?? ""}
                          onChange={(e) => updateText("t3", e.target.value)}
                          placeholder="Inserisci testo 3..."
                        />
                      </Col>
                    )}
                  </Row>
                )}
              </Card.Body>
            </Card>

            {/* Background selector  */}
            <Card className="mb-3">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <strong>Scegli immagine di sfondo (tema: {themeName ?? themeId})</strong>
                  <small className="text-muted">clicca una card</small>
                </div>

                <Row className="g-2">
                  {backgrounds.map((bg) => {
                    const url = `${SERVER_URL}/images/${bg.imageKey}`;
                    const selected = bg.id === activePage?.backgroundId;
                    return (
                      <Col xs={6} md={3} key={bg.id}>
                        <Card
                          className={selected ? "border-primary" : ""}
                          style={{ cursor: "pointer" }}
                          onClick={() => setActiveBackground(bg)}
                        >
                          <Card.Img src={url} />
                          <Card.Body style={{ padding: 8 }}>
                            <small className="text-muted">max campi: {bg.fieldsCount}</small>
                          </Card.Body>
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              </Card.Body>
            </Card>

            <div className="d-flex justify-content-end">
              <Button variant="primary" onClick={save} disabled={!canClickSave}>
                {loading ? "Salvataggio..." : "Salva wrap"}
              </Button>
            </div>
          </Col>
        </Row>
      )}
    </Container>
  );
}
