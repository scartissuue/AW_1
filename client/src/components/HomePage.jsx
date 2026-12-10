import { useEffect, useState } from "react";
import { API } from "../API/API.mjs";
import { Link } from "react-router-dom";
import { Container, Row, Col, Card, Button } from "react-bootstrap";

function HomePage({ loggedIn }) {
  const [publicWraps, setPublicWraps] = useState([]);
  const [privateWraps, setPrivateWraps] = useState([]);
  const [err, setErr] = useState("");
  


  useEffect(() => {
    const load = async () => {
      try {
        const w= await API.getPublicWraps();
        setPublicWraps(w);
      } catch (e) {
        console.error(e);
        setErr(e?.error || "Errore nel caricamento dati");
      }
    };
    load();
  }, []);

  // carica privati quando loggato
  useEffect(() => {
    if (!loggedIn) {
      setPrivateWraps([]);
      return;
    }
    API.getPrivateWraps()
      .then(setPrivateWraps)
      .catch((e) => {
        console.error(e);
        setErr(e?.error || "Errore nel caricamento wrap privati");
      });
  }, [loggedIn]);

  const getThemeName = (id) => themes.find((t) => t.id === id)?.name ?? `Tema ${id}`;

  return (
    <Container className="mt-4">
    <h2 className="mb-3">Wrap pubblici</h2>

    {err && <p className="text-danger">{err}</p>}

    <Row>
      {publicWraps.map(w => (
        <Col md={4} key={w.id} className="mb-3">
          <Card>
 <Card.Body>
  <Card.Title>
    <Link to={`/wraps/${w.id}`} style={{ textDecoration: "none" }}>
      {w.title}
    </Link>
  </Card.Title>

  {/* wrapper non deve essere <p> */}
  <Card.Text as="div" className="mb-2">
    <small className="text-muted">Creato da: {w.authorName}</small>

    {(w.derivedFromTitle || w.derivedFromAuthorName) && (
      <div className="mt-1">
        <small className="text-muted">
          Derivato da:{" "}
          {w.derivedFromWrapId ? (
            <Link to={`/wraps/${w.derivedFromWrapId}`} style={{ textDecoration: "none" }}>
              {w.derivedFromTitle ?? `Wrap #${w.derivedFromWrapId}`}
            </Link>
          ) : (
            <span>{w.derivedFromTitle ?? "wrap"}</span>
          )}
          {w.derivedFromAuthorName ? ` — ${w.derivedFromAuthorName}` : ""}
        </small>
      </div>
    )}
  </Card.Text>

  <Button
    as={Link}
    to={`/create-from-wrap/${w.id}`}
    variant="outline-primary"
    size="sm"
  >
    Crea wrap a partire da questo modello
  </Button>
</Card.Body>

          </Card>
        </Col>
      ))}
    </Row>

    {loggedIn && (
      <>
        <h2 className="mt-4 mb-3">I miei wrap privati</h2>
        <Row>
          {privateWraps.map(w => (
            <Col md={4} key={w.id} className="mb-3">
              <Card bg="light">
                <Card.Body>
                  <Card.Title>
  <Link to={`/wraps/${w.id}`} style={{ textDecoration: "none" }}>
    {w.title}
  </Link>
</Card.Title>
 {(w.derivedFromTitle || w.derivedFromAuthorName) && (
    <Card.Text className="mb-0">
      <small className="text-muted">
        Derivato da:{" "}
        {w.derivedFromWrapId ? (
          <Link to={`/wraps/${w.derivedFromWrapId}`} style={{ textDecoration: "none" }}>
            {w.derivedFromTitle ?? `Wrap #${w.derivedFromWrapId}`}
          </Link>
        ) : (
          <span>{w.derivedFromTitle ?? "wrap"}</span>
        )}
        {w.derivedFromAuthorName ? ` — ${w.derivedFromAuthorName}` : ""}
      </small>
    </Card.Text>
  )}
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </>
    )}
    {loggedIn && (
  <Row className="mt-4">
    <Col className="d-flex justify-content-center">
      <Button as={Link} to="/create" variant="primary">
        Crea nuovo wrap
      </Button>
    </Col>
  </Row>
)}
  </Container>
  );
}
export default HomePage;