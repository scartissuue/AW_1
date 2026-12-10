// Bootstrap
import { Container, Row, Alert } from "react-bootstrap";

// Components
import NavHeader from "./NavHeader.jsx";

// React Router
import { Outlet } from "react-router-dom";

function Layout({ loggedIn, user, handleLogout, message, setMessage }) {
    return (
        <div>
            <NavHeader loggedIn={loggedIn} user={user} handleLogout={handleLogout} />
              <Container fluid className="main">
                <Row>
                    {message && <Alert variant={message.type} onClose={() => setMessage("")} className="my-alert rounded-4 shadow-sm" dismissible>{message.msg}</Alert>}
                </Row>
                <Row>
                    <Outlet />
                </Row>
            </Container>
        </div>
    );
}

export default Layout;