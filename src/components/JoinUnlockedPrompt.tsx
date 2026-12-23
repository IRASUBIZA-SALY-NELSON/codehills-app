import React, { useEffect, useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import { useApp } from '../hooks/AppContext';
import { navigationRef } from '../navigation/navigationRef';
import { isUnlocked } from '../utils/codeHills';

/** True while the main tabs are on screen (not a details page, sign-in or landing). */
function onMainTabs(): boolean {
  if (!navigationRef.isReady()) return false;
  const root = navigationRef.getRootState();
  return root?.routes[root.index]?.name === 'Main';
}

/**
 * One-time pop-up shown when the person has used enough of the app to unlock
 * the Code Hills 1002 offer. It waits until they are back on the main tabs, so
 * it never interrupts the story, place or product they just opened.
 */
export function JoinUnlockedPrompt() {
  const { data, markJoinPromptShown } = useApp();
  const [onMain, setOnMain] = useState(onMainTabs);

  useEffect(() => {
    const update = () => setOnMain(onMainTabs());
    update();
    return navigationRef.addListener('state', update);
  }, []);

  const visible = onMain && isUnlocked(data.joinCodeHills) && !data.joinCodeHills.promptShown;

  return (
    <ConfirmDialog
      visible={visible}
      icon="school-outline"
      title="You unlocked Code Hills 1002"
      message="You have explored CodeHills. Our team has a discount code for Nazli Tech School Rwanda, Cohort 2. You can find it any time in Profile."
      confirmText="See offer"
      cancelText="Later"
      onConfirm={() => {
        markJoinPromptShown();
        navigationRef.navigate('JoinCodeHills');
      }}
      onCancel={markJoinPromptShown}
    />
  );
}
