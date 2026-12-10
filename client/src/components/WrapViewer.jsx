import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { API } from "../API/API.mjs";
import { Container, Button, Spinner, Alert, Carousel} from "react-bootstrap";
import { Link } from "react-router-dom";
import { SERVER_URL } from "../API/API.mjs";


export default function WrapViewer() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [wrap, setWrap] = useState(null);
  const [pages, setPages] = useState([]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErr("");
      try {
        const data = await API.getWrap(id); // { wrap, pages }
        setWrap(data.wrap);
        setPages(data.pages);
        setIdx(0);
      } catch (e) {
        console.error(e);
        setErr(e?.error || "Non posso aprire questo wrap (forse è privato).");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);


  if (loading) {
    return (
      <Container className="mt-4">
        <Spinner />
      </Container>
    );
  }

  if (err) {
    return (
      <Container className="mt-4">
        <Alert variant="danger">{err}</Alert>
        <Button variant="secondary" onClick={() => navigate("/")}>
          Torna alla Home
        </Button>
      </Container>
    );
  }

  if (!wrap || pages.length === 0) {
    return (
      <Container className="mt-4">
        <Alert variant="warning">Wrap vuoto o non trovato.</Alert>
      </Container>
    );
  }


  return (
  <Container className="mt-4">
    <div className="d-flex flex-column align-items-center">
      {/* TITOLO */}
      <h2 className="text-center mb-3">{wrap.title}</h2>

      {/* CAROSELLO CENTRATO */}
      <div className="w-100" style={{ maxWidth: 920 }}>
        <Carousel
          activeIndex={idx}
          onSelect={(selectedIndex) => setIdx(selectedIndex)}
          indicators
          interval={null}
          touch
          slide
          className="rounded-4 overflow-hidden shadow"
        >
          {pages.map((p, i) => {
            const imgUrl = `${SERVER_URL}/images/${p.imageKey}`;

            return (
              <Carousel.Item key={i}>
                {/* “frame” con altezza fissa (bootstrap + inline style) */}
                <div className="position-relative bg-dark" style={{ height: "70vh", minHeight: 520 }}>
                  <img
                    src={imgUrl}
                    alt={`slide-${i + 1}`}
                    className="w-100 h-100 d-block"
                    style={{ objectFit: "cover" }}
                  />

                  {/* overlay testi */}
                  <div className={`position-absolute top-0 start-0 w-100 h-100 d-flex p-4 layout-${p.layoutKey}`}>
                    <div className="text-white" style={{ maxWidth: "70%", textShadow: "0 2px 12px rgba(0,0,0,.8)" }}>
                      {p.t1 && <h2 className="mb-2">{p.t1}</h2>}
                      {p.t2 && <h5 className="mb-2">{p.t2}</h5>}
                      {p.t3 && <p className="mb-0">{p.t3}</p>}
                    </div>
                  </div>
                </div>
              </Carousel.Item>
            );
          })}
        </Carousel>

        {/* BOTTONE SOTTO */}
        <div className="d-flex justify-content-center mt-3">
          <Button as={Link} to={`/create-from-wrap/${wrap.id}`} variant="outline-primary">
            Crea wrap da questo modello
          </Button>
        </div>
      </div>
    </div>
  </Container>
);
}

