import { Routes, Route } from 'react-router';
import { LandingPage } from './pages/LandingPage';
import { GroupPage } from './pages/GroupPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/group/:code" element={<GroupPage />} />
    </Routes>
  );
}
