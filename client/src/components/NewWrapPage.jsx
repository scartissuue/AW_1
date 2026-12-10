import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../API/API.mjs";
import { SERVER_URL } from "../API/API.mjs";
import { Container, Row, Col, Card, Button, Form, Alert, Spinner, Badge } from "react-bootstrap";

export default function NewWrapPage({ loggedIn }) {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [themes, setThemes] = useState([]);
  const [themeId, setThemeId] = useState(null);

  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState(null);
  const [templatePages, setTemplatePages] = useState([]);


  const [backgrounds, setBackgrounds] = useState([]);

  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState("private");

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
    const loadThemes = async () => {
      setLoading(true);
      setErr("");
      try {
        const t = await API.getThemes();
        setThemes(t);
      } catch (e) {
        console.error(e);
        setErr(e?.error || "Errore nel caricamento dei temi");
      } finally {
        setLoading(false);
      }
    };
    loadThemes();
  }, [loggedIn, navigate]);


  //when themeId is chosen: load templates and backgrounds for the theme
  useEffect(() => {
    if (!themeId) return;

    const load = async () => {
      setErr("");
      setLoading(true);
      try {
        const [tpls, bgs] = await Promise.all([
          API.getTemplatesByTheme(themeId),
          API.getBackgroundsByTheme(themeId),
        ]);
        setTemplates(tpls);
        setBackgrounds(bgs);

        //reset next steps
        setTemplateId(null);
        setTemplatePages([]);
        setPages([]);
        setActiveIdx(0);

        // default title
        setTitle(`Il mio wrap - ${themeName ?? ""}`.trim());
        setVisibility("private");
      } catch (e) {
        console.error(e);
        setErr(e?.error || "Errore nel caricamento di templates/backgrounds");
      } finally {
        setLoading(false);
      }
    };

    load();
    
  }, [themeId]);

  //when I choose a template: I load the template pages and initialize the wrap pages
  useEffect(() => {
    if (!templateId) return;

    const loadTemplatePages = async () => {
      setErr("");
      setLoading(true);
      try {
        const tps = await API.getTemplatePages(templateId);
        setTemplatePages(tps);

        const init = tps
          .sort((a, b) => a.pageIndex - b.pageIndex)
          .map((p) => {
            const bg = backgrounds.find((b) => b.id === p.backgroundId);
            return {
              pageIndex: p.pageIndex,
              backgroundId: p.backgroundId,
              imageKey: bg?.imageKey,
              layoutKey: bg?.layoutKey,
              fieldsCount: bg?.fieldsCount ?? 1,
              t1: p.t1 ?? "",
              t2: p.t2 ?? "",
              t3: p.t3 ?? "",
            };
          });

        // at least 3 pages
        while (init.length < 3) {
          const base = init[0];
          init.push({
            pageIndex: init.length,
            backgroundId: base?.backgroundId ?? backgrounds[0]?.id,
            imageKey: base?.imageKey ?? backgrounds[0]?.imageKey,
            layoutKey: base?.layoutKey ?? backgrounds[0]?.layoutKey,
            fieldsCount: base?.fieldsCount ?? backgrounds[0]?.fieldsCount ?? 1,
            t1: "",
            t2: "",
            t3: "",
          });
        }

        // normalize pageIndex 0..n-1
        const normalized = init.map((p, i) => ({ ...p, pageIndex: i }));
        setPages(normalized);
        setActiveIdx(0);

        const chosenTpl = templates.find((t) => t.id === templateId);
        if (chosenTpl?.title) setTitle(`Il mio wrap - ${chosenTpl.title}`);
      } catch (e) {
        console.error(e);
        setErr(e?.error || "Errore nel caricamento delle pagine del template");
      } finally {
        setLoading(false);
      }
    };

    loadTemplatePages();
    
  }, [templateId]);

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
              // if new bg has fewer fields, clear extra texts
              t2: bg.fieldsCount >= 2 ? p.t2 : "",
              t3: bg.fieldsCount >= 3 ? p.t3 : "",
            }
          : p
      )
    );
  };

  const updateText = (key, value) => {
    setTriedSave(false);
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
  !!templateId &&
  title.trim().length > 0 &&
  pages.length >= 3 &&
  pages.every((p) => p.backgroundId && p.imageKey);

const canClickSave = canSubmit && !(triedSave && invalidText) && !loading;

const save = async () => {
  setErr("");
  setTriedSave(true);

  if (!canSubmit) return;
  if (invalidPageIndexes.length > 0) {
    setErr("");
    return;
  }

  try {
    const payload = {
      themeId,
        title: title.trim(),
        visibility,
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

  if (loading && themes.length === 0) {
    return (
      <Container className="mt-4">
        <Spinner />
      </Container>
    );
  }

  return (
    <Container className="mt-4">
      <h2 className="mb-3">Crea nuovo wrap</h2>

      {err && <Alert variant="danger">{err}</Alert>}
      {templateId && triedSave && invalidPageIndexes.length > 0 && (
   <Alert variant="warning">
    Non puoi salvare finché non compili almeno <strong>un</strong> campo di testo per ogni pagina.
  
  </Alert>
  )}

      <Card className="mb-3">
        <Card.Body>
          <Row className="g-3">
            <Col md={4}>
              <Form.Label>Tema</Form.Label>
              <Form.Select
                value={themeId ?? ""}
                onChange={(e) => setThemeId(Number(e.target.value) || null)}
              >
                <option value="">Seleziona un tema...</option>
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Form.Select>
            </Col>

            <Col md={4}>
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

      {/* STEP TEMPLATE */}
      {themeId && (
        <Card className="mb-3">
          <Card.Body>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div>
                <h5 className="mb-0">Seleziona un template</h5>
                <small className="text-muted">
                  Tema corrente: <strong>{themeName}</strong>
                </small>
              </div>
              {loading && <Spinner size="sm" />}
            </div>

            <Row className="g-3">
              {templates.map((t) => (
                <Col md={4} key={t.id}>
                  <Card
                    className={`h-100 ${templateId === t.id ? "border-primary" : ""}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => setTemplateId(t.id)}
                  >
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start">
                        <Card.Title className="mb-1">{t.title}</Card.Title>
                        <Badge bg="secondary">{themeName}</Badge>
                      </div>
                      <Card.Text className="text-muted" style={{ fontSize: "0.95rem" }}>
                        {t.description || "Template del tema selezionato"}
                      </Card.Text>
                      <div className="text-muted">Minimo 3 pagine</div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card.Body>
        </Card>
      )}

      {/* EDITOR PAGINE */}
      {templateId && pages.length > 0 && (
        <Row className="g-3">
          {/* Colonna sinistra: elenco pagine */}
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
                  return (
                    <div
                      key={i}
                      onClick={() => setActiveIdx(i)}
                      style={{
                        cursor: "pointer",
                        border: i === activeIdx ? "2px solid #0d6efd" : "1px solid #ddd",
                        borderRadius: 8,
                        padding: 8,
                        marginBottom: 8,
                      }}
                    >
      

                      <div className="d-flex justify-content-between align-items-center">
                        <div>Pagina {i + 1}</div>

                        <div className="d-flex align-items-center gap-2">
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

                             {pages.length > 3 && i >= 3 && (
                               <Button
                                 size="sm"
                              variant="outline-danger"
                              onClick={(e) => {
                                e.stopPropagation();     // evita che cambi pagina attiva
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

          {/* Colonna destra: preview + form + backgrounds */}
          <Col md={9}>
            <Card className="mb-3">
              <Card.Body>
                <h5 className="mb-3">Modifica pagina {activeIdx + 1}</h5>

                {/* Preview (usa CSS già tua: wrap-card ecc.) */}
                <div className="wrap-card-wrapper mb-3">
                  <Card className="bg-dark text-white wrap-card">
                    <div className="wrap-media">
                      <Card.Img
                        src={`${SERVER_URL}/images/${activePage.imageKey}`}
                        alt={`slide-${activeIdx + 1}`}
                        className="wrap-img"
                      />
                      <Card.ImgOverlay className={`wrap-overlay layout-${activePage.layoutKey}`}>
                        <div className="wrap-textbox">
                          {activePage.t1 && <h2 className="mb-2">{activePage.t1}</h2>}
                          {activePage.t2 && <h5 className="mb-2">{activePage.t2}</h5>}
                          {activePage.t3 && <p className="mb-0">{activePage.t3}</p>}
                        </div>
                      </Card.ImgOverlay>
                    </div>
                  </Card>
                </div>

                {/* Form testi */}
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
              </Card.Body>
            </Card>

            {/* Selettore backgrounds (card piccole, in base al tema) */}
            <Card className="mb-3">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <strong>Scegli immagine di sfondo (tema: {themeName})</strong>
                  <small className="text-muted">clicca una card</small>
                </div>

                <Row className="g-2">
                  {backgrounds.map((bg) => {
                    const url = `${SERVER_URL}/images/${bg.imageKey}`;
                    const selected = bg.id === activePage.backgroundId;
                    return (
                      <Col xs={6} md={3} key={bg.id}>
                        <Card
                          className={selected ? "border-primary" : ""}
                          style={{ cursor: "pointer" }}
                          onClick={() => setActiveBackground(bg)}
                        >
                          <Card.Img src={url} />
                          <Card.Body style={{ padding: 8 }}>
                            <small className="text-muted">
                               massimo numero di campi : {bg.fieldsCount}
                            </small>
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
