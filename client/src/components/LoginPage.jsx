//react
import { useState } from "react";
//react-router-dom
import { useNavigate } from "react-router-dom";

//bootstrap
import { Form, Button, Card, Alert } from "react-bootstrap";

export default function LoginPage({ handleLogin }) {
  //useNavigate
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  const ERROR_MSG = "Username e password errati, riprovare";

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    
    if (username.trim() === "" || password.trim() === "") {
      setErr(ERROR_MSG);
      return;
    }
    try {
      await handleLogin({ username, password });
      navigate("/"); // dopo login torna in home
      
    } catch (e) {
      console.error(e);
      setErr(ERROR_MSG);
    }
  };

  return (
    <Card className="mt-5 mx-auto" style={{ maxWidth: 400 }}>
    <Card.Body>
      <Card.Title className="mb-3">Login</Card.Title>


        {err && (
          <Alert variant="danger" className="mb-3">
            {err}
          </Alert>
        )}

      <Form onSubmit={onSubmit}>
        <Form.Group className="mb-3">
          <Form.Label>Username</Form.Label>
          <Form.Control
            value={username}
            onChange={(e) => {
                setUsername(e.target.value);
                if (err) setErr("");
              }}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Password</Form.Label>
          <Form.Control
            type="password"
            value={password}
             onChange={(e) => {
                setPassword(e.target.value);
                if (err) setErr("");
              }}
          />
        </Form.Group>

        <Button type="submit">Accedi</Button>
      </Form>
    </Card.Body>
  </Card>
  );
}
