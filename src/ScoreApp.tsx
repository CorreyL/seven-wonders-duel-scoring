import {
  useEffect,
  useRef,
  useState,
} from 'react'
import './ScoreApp.css'
import posthog, { isPostHogConfigured } from './posthog';

import {
  ActiveExpansions,
  AppPages,
  Player,
  PlayerScores,
  PlayerOwnedWonders,
  Scoring,
  ScoringContext,
  WondersContext,
  WonderKeys,
} from './shared.types';

import {
  ActivatedExpansionsContext,
  OwnedWondersContext,
  PlayerScoringContext,
} from './context';

import {
  Expansions,
  OwnedWonders,
  Results,
  Scoring as ScoringPage,
} from './pages';

const scoreFlowLogger = posthog.logger;

const journeyScreenNames: Record<AppPages, string> = {
  [AppPages.ExpansionSelection]: 'opening',
  [AppPages.WonderSelection]: 'wonder_selection',
  [AppPages.Scoring]: 'scoring',
  [AppPages.Results]: 'results',
};

const ScoringFactory = (): Scoring => ({
  civilian: {
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
  },
  coins: 0,
  commercial: {
    3: 0,
  },
  divinity: {
    aphrodite: false,
    astarte: 0,
    ra: false,
  },
  grandTemple: 0,
  guildBase: {
    builders: 0,
    moneylenders: 0,
    magistrates: 0,
    merchants: 0,
    scientists: 0,
    shipowners: 0,
    tactician: 0,
  },
  military: 0,
  progress: {
    agriculture: false,
    mathematics: 0,
    mysticism: 0,
    philosophy: false,
  },
  science: {
    1: 0,
    2: 0,
    3: 0,
  },
  wonders: new Set<WonderKeys>,
});

function ScoreApp() {
  const [lightModeAvailable, setLightModeAvailable] = useState(false);
  const [lightMode, setLightMode] = useState(false);
  const [ appPage, setAppPage ] = useState<AppPages>(AppPages.ExpansionSelection);
  const lastTrackedPage = useRef<AppPages>();
  const [ activeExpansions, setActiveExpansions ] = useState<ActiveExpansions>({
    agora: false,
    pantheon: false,
  });
  const [ currentPlayer, setCurrentPlayer ] = useState<Player>(Player.One);
  const [ playerScores, setPlayerScores ] = useState<PlayerScores>({
    [Player.One]: ScoringFactory(),
    [Player.Two]: ScoringFactory(),
  });
  const [ playerOwnedWonders, setPlayerOwnedWonders ] = useState<PlayerOwnedWonders>({
    [Player.One]: new Set<WonderKeys>(),
    [Player.Two]: new Set<WonderKeys>(),
  });

  useEffect(() => {
    if (!isPostHogConfigured) return;

    const updateLightModeAvailability = () => {
      setLightModeAvailable(Boolean(posthog.isFeatureEnabled('light-mode')));
    };

    updateLightModeAvailability();
    posthog.onFeatureFlags(updateLightModeAvailability);
  }, []);

  const changePage = (pageIncrement: number): void => {
    const nextPage = appPage + pageIncrement;

    if (isPostHogConfigured && nextPage === AppPages.Scoring) {
      const logAttributes = {
        pantheon_enabled: activeExpansions.pantheon,
      };

      posthog.capture('scoring_started', logAttributes);
      scoreFlowLogger.info('scoring_started', logAttributes);
    }
    if (isPostHogConfigured && nextPage === AppPages.Results) {
      const logAttributes = {
        pantheon_enabled: activeExpansions.pantheon,
      };

      posthog.capture('score_calculation_completed', logAttributes);
      scoreFlowLogger.info('score_calculation_completed', logAttributes);
    }

    setAppPage(nextPage);
  };

  const changePlayer = (): void => {
    setCurrentPlayer(currentPlayer === Player.One ? Player.Two : Player.One);
  };

  const maxWonders = (activeExpansions.pantheon && playerScores[currentPlayer].divinity.ra) ? 5 : 4;

  useEffect(() => {
    if (
      appPage !== AppPages.ExpansionSelection
      && playerOwnedWonders[currentPlayer].size < maxWonders
    ) {
      /**
       * @todo Add a modal indicating why the page automatically went
       * back to Wonder selection
       */
      setAppPage(AppPages.WonderSelection);
    }
  }, [appPage, currentPlayer, playerOwnedWonders, maxWonders]);

  useEffect(() => {
    if (!isPostHogConfigured || lastTrackedPage.current === appPage) return;

    lastTrackedPage.current = appPage;
    posthog.capture('app_screen_viewed', {
      screen: journeyScreenNames[appPage],
    });
  }, [appPage]);

  const getCurrentPlayerContext = (): ScoringContext => {
    return ({
      currentPlayer,
      playerScore: playerScores[currentPlayer],
      setPlayerScores,
    })
  };

  const getCurrentPlayerOwnedWondersContext = (): WondersContext => {
    return ({
      currentPlayer,
      ownedWonders: playerOwnedWonders[currentPlayer],
      setOwnedWonders: setPlayerOwnedWonders,
    });
  };

  const changePageComponent = (): JSX.Element => (
    <div
      className="page-change"
    >
      <button
        disabled={appPage === AppPages.ExpansionSelection}
        className="disabled:opacity-50"
        onClick={() => {changePage(-1)}}
      >
        Previous Page
      </button>
      <button
        disabled={
          appPage === AppPages.Results
          || (
            // If the player hasn't selected 4 wonders, they cannot progress
            // to the Scoring page
            appPage === AppPages.WonderSelection
            && playerOwnedWonders[currentPlayer].size < maxWonders
          )
        }
        className="disabled:opacity-50"
        onClick={() => {changePage(1)}}
      >
        Next Page
      </button>
    </div>
  );

  return (
    <main data-theme={lightMode ? 'light' : 'dark'}>
      {lightModeAvailable && (
        <button
          type="button"
          className="theme-toggle"
          aria-pressed={lightMode}
          onClick={() => setLightMode((enabled) => !enabled)}
        >
          {lightMode ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        </button>
      )}
      {changePageComponent()}
      {
        ![AppPages.Results, AppPages.ExpansionSelection].includes(appPage)
        && (
          <div>
            <p>Current Player: {currentPlayer}</p>
            <button onClick={changePlayer}>Change Player</button>
          </div>
        )
      }
      <ActivatedExpansionsContext.Provider value={{activeExpansions, setActiveExpansions}}>
        <OwnedWondersContext.Provider value={getCurrentPlayerOwnedWondersContext()}>
          <PlayerScoringContext.Provider value={getCurrentPlayerContext()}>
            {
              appPage === AppPages.ExpansionSelection
              && <Expansions/>
            }
            {
              appPage === AppPages.WonderSelection
              && <OwnedWonders/>
            }
            {
              appPage === AppPages.Scoring
              && (
                <ScoringPage
                  currentPlayer={currentPlayer}
                  playerScores={playerScores}
                />
              )
            }
            {
              appPage === AppPages.Results
              && (
                <Results
                  playerScores={playerScores}
                />
              )
            }
          </PlayerScoringContext.Provider>
        </OwnedWondersContext.Provider>
      </ActivatedExpansionsContext.Provider>
      {
        // Even on mobile devices, the results page takes up the whole screen,
        // and users won't need to scroll to the bottom of the results page
        appPage !== AppPages.Results
        && changePageComponent()
      }
    </main>
  );
}

export default ScoreApp
