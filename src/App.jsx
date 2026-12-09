import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import BuilderPage from './components/BuilderPage.jsx';
import CatalogPage from './components/CatalogPage.jsx';
import TrainerPage from './components/TrainerPage.jsx';
import ProfilePage from './components/ProfilePage.jsx';
import {
  fetchSsrBanner,
  fetchServerBuilds,
  saveBuildToServer,
  deleteBuildOnServer,
  fetchCurrentSession,
  setServerThemePreference
} from './services/localServerApi.js';

export default function App() {
  const [builds, setBuilds] = useState([]);
  const [ssrData, setSsrData] = useState({ html: '', theme: 'night' });
  const [currentUser, setCurrentUser] = useState(null);

  const refreshServerState = async () => {
    try {
      const [banner, buildsRes, sessionRes] = await Promise.all([
        fetchSsrBanner(),
        fetchServerBuilds(),
        fetchCurrentSession()
      ]);
      setSsrData(banner);
      setBuilds(buildsRes.builds || []);
      setCurrentUser(sessionRes.user || null);
    } catch {
      // Якщо сервер тимчасово недоступний, залишаємо поточні дані.
    }
  };

  useEffect(() => {
    refreshServerState();
  }, []);

  useEffect(() => {
    if (ssrData.theme === 'day') {
      document.body.classList.add('day-theme');
    } else {
      document.body.classList.remove('day-theme');
    }
  }, [ssrData.theme]);

  const handleSaveBuild = async (newBuild) => {
    try {
      const res = await saveBuildToServer(newBuild);
      setBuilds((prev) => [res.build, ...prev]);
      const banner = await fetchSsrBanner();
      setSsrData(banner);
    } catch {
      setBuilds((prev) => [newBuild, ...prev]);
    }
  };

  const handleDeleteBuild = async (id) => {
    await deleteBuildOnServer(id);
    setBuilds((prev) => prev.filter((b) => Number(b.id) !== Number(id)));
    const banner = await fetchSsrBanner();
    setSsrData(banner);
  };

  const handleImportBuilds = (importedList) => {
    setBuilds((prev) => [...importedList, ...prev]);
  };

  const handleThemeChange = async (mode) => {
    try {
      await setServerThemePreference(mode);
      const banner = await fetchSsrBanner();
      setSsrData(banner);
    } catch {
      // Не змінюємо тему, якщо запит завершився помилкою.
    }
  };

  return (
    <>
      <Header />

      {ssrData.html && (
        <section className="container ssr-wrapper" aria-label="Інформація, згенерована на сервері">
          <div dangerouslySetInnerHTML={{ __html: ssrData.html }} />
        </section>
      )}

      <Routes>
        <Route path="/" element={<Navigate to="/builder" replace />} />
        <Route path="/builder" element={<BuilderPage onSaveBuild={handleSaveBuild} />} />
        <Route
          path="/catalog"
          element={
            <CatalogPage
              builds={builds}
              onImportBuilds={handleImportBuilds}
              onDeleteBuild={handleDeleteBuild}
              currentUser={currentUser}
              onCommentChange={refreshServerState}
            />
          }
        />
        <Route path="/trainer" element={<TrainerPage />} />
        <Route
          path="/profile"
          element={
            <ProfilePage
              currentUser={currentUser}
              onAuthChange={refreshServerState}
              currentTheme={ssrData.theme}
              onThemeChange={handleThemeChange}
            />
          }
        />
        <Route path="*" element={<Navigate to="/builder" replace />} />
      </Routes>

      <Footer />
    </>
  );
}
