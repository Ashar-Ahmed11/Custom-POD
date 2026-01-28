import './App.css';
import { Switch, Route } from 'react-router-dom/cjs/react-router-dom.min';
import Designer from './editor/Designer';

function App() {
  return (
    <>
      <Switch>
        <Route path="/" exact>
          <Designer />
        </Route>
      </Switch>
    </>

  );
}

export default App;
