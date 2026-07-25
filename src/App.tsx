import { Routes, Route } from 'react-router';
import Layout from './components/Layout';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Import from './pages/Import';
import Profile from './pages/Profile';
import About from './pages/About';
import Login from './pages/Login';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="import" element={<Import />} />
        <Route path="u/:handle" element={<Profile />} />
        <Route path="u/:handle/:n" element={<Profile />} />
        <Route path="about" element={<About />} />
        <Route path="faq" element={<About />} />
        <Route path="login" element={<Login />} />
      </Route>
    </Routes>
  );
}
