import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import AppShell from './components/layout/AppShell.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import AnalysisLoader from './components/analysis/AnalysisLoader.jsx';
import HomePage from './pages/HomePage.jsx';
import { resetAnalysis } from './app/features/analysis/analysisSlice.js';

export default function App() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.analysis.status);
  const previewUrl = useSelector((state) => state.analysis.previewUrl);
  const [resultsRoute, setResultsRoute] = useState(
    () => window.location.hash === '#results',
  );

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (status === 'succeeded') {
      if (window.location.hash !== '#results') {
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${window.location.search}#results`,
        );
      }
      setResultsRoute(true);
    }
  }, [status]);

  useEffect(() => {
    function syncResultsRoute() {
      setResultsRoute(window.location.hash === '#results');
    }

    window.addEventListener('hashchange', syncResultsRoute);
    return () => window.removeEventListener('hashchange', syncResultsRoute);
  }, []);

  function returnToUpload() {
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
    setResultsRoute(false);
    dispatch(resetAnalysis());
  }

  let page = <HomePage />;
  if (status === 'analyzing') {
    page = <AnalysisLoader />;
  } else if (status === 'succeeded' || resultsRoute) {
    page = <ResultsPage onStartOver={returnToUpload} />;
  }

  return (
    <AppShell>
      {page}
    </AppShell>
  );
}
