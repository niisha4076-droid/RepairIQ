import { useEffect, useState } from 'react';
import HomePage from './pages/HomePage.jsx';
import AssessmentPage from './pages/AssessmentPage.jsx';
import ResultsDashboard from './pages/ResultsDashboard.jsx';

const routePaths = {
  home: '/',
  assessment: '/assessment',
  results: '/results',
};

function currentPage() {
  if (window.location.pathname === routePaths.results) return 'results';
  if (window.location.pathname === routePaths.assessment) return 'assessment';
  return 'home';
}

function App() {
  const [selectedAppliance, setSelectedAppliance] = useState(null);
  const [page, setPage] = useState(currentPage);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [routeNotice, setRouteNotice] = useState(() =>
    currentPage() === 'assessment'
      ? 'Choose an appliance from the homepage to begin an assessment.'
      : '',
  );

  useEffect(() => {
    function handlePopState() {
      const nextPage = currentPage();
      setPage(nextPage);
      setRouteNotice(
        nextPage === 'assessment' && !selectedAppliance
          ? 'Choose an appliance from the homepage to begin an assessment.'
          : '',
      );
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [selectedAppliance]);

  function navigate(nextPage) {
    window.history.pushState(null, '', routePaths[nextPage]);
    setPage(nextPage);
    setRouteNotice('');
  }

  if (page === 'results') {
    return (
      <ResultsDashboard
        result={assessmentResult}
        appliance={selectedAppliance}
        onBackToAssessment={() => navigate('assessment')}
        onHome={() => navigate('home')}
      />
    );
  }

  if (page === 'assessment' && selectedAppliance) {
    return (
      <AssessmentPage
        key={selectedAppliance.id}
        appliance={selectedAppliance}
        initialValues={assessmentResult?.submission}
        onBack={() => navigate('home')}
        onSubmitResult={(result) => {
          setAssessmentResult(result);
          navigate('results');
        }}
      />
    );
  }

  return (
    <HomePage
      initialSelectedApplianceId={selectedAppliance?.id}
      notice={routeNotice}
      onStartAssessment={(appliance) => {
        setAssessmentResult(null);
        setSelectedAppliance(appliance);
        navigate('assessment');
      }}
    />
  );
}

export default App;
