import { Link, useNavigate , useLocation} from "react-router-dom";
import { Navbar, Nav, Container, Button } from "react-bootstrap";

function NavHeader({ loggedIn, user, handleLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const showHome = location.pathname !== "/";

  const onLogout = async () => {
    await handleLogout();
    navigate("/"); // torna in home
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand as={Link} to="/">
          Il mio anno in…
        </Navbar.Brand>


        <Nav className="ms-auto">
          {showHome && (
    <Nav.Link as={Link} to="/" className="me-3">
      Torna alla Home
    </Nav.Link>
  )}
          {!loggedIn ? (
            <Nav.Link as={Link} to="/login">
              Login
            </Nav.Link>
          ) : (
            <>
              <Navbar.Text className="me-3">
                {user?.name || user?.username}
              </Navbar.Text>
              <Button variant="outline-light" onClick={onLogout}>
                Logout
              </Button>
            </>
          )}
        </Nav>
      </Container>
    </Navbar>
  );
}
export default NavHeader;