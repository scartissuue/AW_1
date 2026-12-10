
//React
import { useEffect, useState } from "react";
import { Routes, Route , Navigate} from "react-router-dom";

//Components
import CreateFromWrapPage from "./components/CreateFromWrapPage.jsx";
import HomePage from "./components/HomePage.jsx";
import LoginPage from "./components/LoginPage.jsx";
import Layout  from "./components/layout/Layout.jsx";
import WrapViewer from "./components/WrapViewer.jsx";
import NewWrapPage from "./components/NewWrapPage.jsx";

//APIs
import { API } from "./API/API.mjs";

function App() {

  // login state and user data
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState(undefined);


  // Check if the user is logged in and fetch user data
  useEffect(() => {
  const checkAuth = async () => {
    try {
      const user = await API.getUserInfo();
      setLoggedIn(true);
      setUser(user);
    } catch (err) {
      
    }
  };
  checkAuth();
}, []);

  //Handle user login with credentials
  const handleLogin = async (credentials) => {
    try {
      const u = await API.logIn(credentials); // credentials = { username, password }
      setLoggedIn(true);
      setUser(u);
    } catch (error) {
      console.error(`ERROR: ${error}`);
      throw new Error("Login non riuscito. Verifica nome utente e password.");
    }
  };

const handleLogout = async () => {
try {
      await API.logOut();
      setLoggedIn(false);
      setUser(undefined);
    }
    catch (error) {
      console.error(`ERROR: ${error.message}`);
    }
  };

  /* ROUTES */
  return (
<Routes>
  <Route element={<Layout loggedIn={loggedIn} user={user} handleLogout={handleLogout} />}>
    {/* PUBBLICHE */}
    <Route path="/" element={<HomePage loggedIn={loggedIn} />} />
    <Route path="/login" element={<LoginPage handleLogin={handleLogin} />} />
    <Route path="/wraps/:id" element={<WrapViewer />} />

    {/* PROTETTE */}
    <Route path="/create" element={loggedIn ? <NewWrapPage loggedIn={loggedIn} /> : <Navigate to="/login" replace />}/>
    <Route path="/create-from-wrap/:id" element={loggedIn ? <CreateFromWrapPage loggedIn={loggedIn} /> : <Navigate to="/login" replace />} />
  </Route>
</Routes>


  );
}




export default App
