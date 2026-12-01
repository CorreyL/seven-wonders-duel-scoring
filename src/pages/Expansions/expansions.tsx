import {
  useContext,
  useEffect,
  useState,
} from 'react';

import { ActivatedExpansionsContext } from '../../context';
import posthog, { isPostHogConfigured } from '../../posthog';

import Agora from '/src/assets/boxart/agora.webp';
import Base from '/src/assets/boxart/base.webp';
import Pantheon from '/src/assets/boxart/pantheon.webp';
import PlusSymbol from '/src/assets/plus-symbol.webp';

import './expansions.css';

function Expansion() {
  const {
    activeExpansions,
    setActiveExpansions,
  } = useContext(ActivatedExpansionsContext);
  const [showAgoraToast, setShowAgoraToast] = useState(false);

  useEffect(() => {
    if (!showAgoraToast) {
      return;
    }

    const timeoutId = window.setTimeout(() => setShowAgoraToast(false), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [showAgoraToast]);

  return (
    <div className="expansion-selection">
      <div>
        Select any applicable Expansions used for the game being scored
      </div>
      <div>
        Expansions Selected:
        {
          (!activeExpansions.pantheon && !activeExpansions.agora)
          && <span> None</span>
        }
        {
          (activeExpansions.pantheon && !activeExpansions.agora)
          && <span> Pantheon</span>
        }
        {
          (activeExpansions.pantheon && activeExpansions.agora)
          && <span> Pantheon + Agora</span>
        }
      </div>
      <img className="base-game-image" src={Base}/>
      <img src={PlusSymbol}/>
      <div className="flex flex-row gap-2">
        <div className="select-expansion-container flex-1 w-5/12">
          {
            /**
             * @todo If Wonders or Scoring has been started, reset all
             * selections and scoring if expansions change, to ensure the app
             * does not fall into a state where, for example, the Pantheon
             * specific Wonder is selected, but then the user has subsequently
             * de-selected the Pantheon expansion
             */
          }
          <img
            onClick={() => {
              const pantheonEnabled = !activeExpansions.pantheon;

              if (isPostHogConfigured) {
                posthog.capture('expansion_selection_changed', {
                  expansion: 'pantheon',
                  enabled: pantheonEnabled,
                });
              }

              setActiveExpansions((prevActiveExpansions) => ({
                ...prevActiveExpansions,
                pantheon: pantheonEnabled,
              }));
            }}
            src={Pantheon}
          />
          {
            activeExpansions.pantheon
            && <div className="overlay"></div>
          }
        </div>
        <div className="select-expansion-container flex-1 w-5/12">
          <img
            className="disabled-expansion flex-1"
            src={Agora}
            onClick={() => {
              setShowAgoraToast(true);

              if (isPostHogConfigured) {
                posthog.capture('expansion_interest_clicked', {
                  expansion: 'agora',
                  enabled: false,
                });
              }
            }}
          />
        </div>
      </div>
      {showAgoraToast && (
        <div className="agora-interest-toast" role="status" aria-live="polite">
          <span>
            Thank you for your interest in us supporting the Agora expansion! Our team has been notified
          </span>
          <button
            className="agora-interest-toast-close"
            type="button"
            aria-label="Close notification"
            onClick={() => setShowAgoraToast(false)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default Expansion;
