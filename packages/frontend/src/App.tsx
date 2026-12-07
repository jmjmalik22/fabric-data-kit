import { DataMap } from './pages/DataMap';
import { HowItWorks } from './pages/HowItWorks';
import { useHashTab } from './Shell';

import './kit.css';

function App() {
  const [tab, setTab] = useHashTab();
  return tab === 'how' ? <HowItWorks tab={tab} onTab={setTab} /> : <DataMap tab={tab} onTab={setTab} />;
}

export default App;
