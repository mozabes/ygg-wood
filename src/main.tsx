import '@mozabes/ygg-ui/styles';
import { Container, Navbar, Select, Stack, Text, ThemeToggle } from '@mozabes/ygg-ui';
import { StrictMode, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { ProjectPage } from './ProjectPage';
import { PROJECTS } from './projects';
import styles from './wood.module.css';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
/** The open project's id is the address: `#/printer-closet`. */
const readId = () => window.location.hash.replace(/^#\/?/, '');

function App() {
  const id = useSyncExternalStore(subscribe, readId);
  const project = PROJECTS.find((p) => p.id === id) ?? PROJECTS[0];
  return (
    <>
      <Navbar
        className={styles.screen}
        contained="xLarge"
        brand={<Text weight="bold">ygg-wood</Text>}
        actions={
          <Stack direction="row" gap="medium" align="center">
            <Select variant="button" inline aria-label="Project" value={project.id} onChange={(e) => (window.location.hash = `/${e.target.value}`)}>
              {PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
            <ThemeToggle auto target="html" storageKey="ygg-wood.theme" />
          </Stack>
        }
      />
      <Container size="xLarge" as="main">
        <Stack padding="large">
          <ProjectPage key={project.id} project={project} />
        </Stack>
      </Container>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
