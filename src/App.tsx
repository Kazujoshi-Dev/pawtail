import React, {useCallback, useState} from 'react';
import {AuthScreen} from './components/AuthScreen';
import {HistoryView} from './components/HistoryView';
import {JournalView} from './components/JournalView';
import {Navigation} from './components/Navigation';
import {OfflineIndicator} from './components/PWAInstallButton';
import {ProfileSection, ProfileView} from './components/ProfileView';
import {StatsView} from './components/StatsView';
import {WalkReplayView} from './components/WalkReplayView';
import {WalkTrackerView} from './components/WalkTrackerView';
import {useWalkTracker} from './hooks/useWalkTracker';
import {authService} from './services/authService';
import {journalService} from './services/journalService';
import {walkService} from './services/walkService';
import {AppTab, JournalEntry, UserAccount, WalkRecord} from './types/models';

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() => authService.getCurrentUser());
  const [allUsers, setAllUsers] = useState<UserAccount[]>(() => authService.listUsers());
  const [walks, setWalks] = useState<WalkRecord[]>(() =>
    user ? walkService.getWalksForUser(user.id) : [],
  );
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    user ? journalService.getEntriesForUser(user.id) : [],
  );
  const [activeTab, setActiveTab] = useState<AppTab>('walk');
  const [profileSection, setProfileSection] = useState<ProfileSection>('dog');
  const [selectedWalk, setSelectedWalk] = useState<WalkRecord | null>(null);

  const tracker = useWalkTracker(user?.id ?? 'guest', user?.dog.name ?? 'Pies', user?.biometrics);

  const refreshForUser = useCallback((nextUser: UserAccount | null) => {
    setUser(nextUser);
    setAllUsers(authService.listUsers());
    setWalks(nextUser ? walkService.getWalksForUser(nextUser.id) : []);
    setJournalEntries(nextUser ? journalService.getEntriesForUser(nextUser.id) : []);
    setSelectedWalk(null);
  }, []);

  if (!user) {
    return (
      <>
        <AuthScreen
          existingUsers={allUsers}
          onAuthenticated={(loggedIn) => {
            refreshForUser(loggedIn);
            setActiveTab('walk');
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  const handleWalkSaved = (saved: WalkRecord) => {
    walkService.saveWalk(saved);
    setWalks(walkService.getWalksForUser(user.id));
  };

  const handleDeleteWalk = (walkId: string) => {
    walkService.deleteWalk(walkId);
    setWalks(walkService.getWalksForUser(user.id));
    setSelectedWalk(null);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F8F6] text-[#162019]">
      <Navigation
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'history') setSelectedWalk(null);
        }}
        user={user}
        isWalking={tracker.status !== 'idle'}
      />

      <main className="w-full px-4 pb-24 pt-4 sm:px-6 lg:py-8 lg:pl-72 lg:pr-8">
        <div className="w-full">
          {activeTab === 'walk' && (
            <WalkTrackerView
              tracker={tracker}
              dogName={user.dog.name}
              biometrics={user.biometrics}
              onWalkSaved={handleWalkSaved}
              onOpenCalorieSettings={() => {
                setProfileSection('calories');
                setActiveTab('profile');
              }}
            />
          )}

          {activeTab === 'history' &&
            (selectedWalk ? (
              <WalkReplayView
                walk={selectedWalk}
                onBack={() => setSelectedWalk(null)}
                onDelete={handleDeleteWalk}
              />
            ) : (
              <HistoryView
                walks={walks}
                onSelectWalk={setSelectedWalk}
                onStartNewWalk={() => setActiveTab('walk')}
              />
            ))}

          {activeTab === 'journal' && (
            <JournalView
              entries={journalEntries}
              userId={user.id}
              dogName={user.dog.name}
              onSaveEntry={(entry) => {
                journalService.saveEntry(entry);
                setJournalEntries(journalService.getEntriesForUser(user.id));
              }}
              onToggleComplete={(entryId) => {
                journalService.toggleComplete(entryId);
                setJournalEntries(journalService.getEntriesForUser(user.id));
              }}
              onDeleteEntry={(entryId) => {
                journalService.deleteEntry(entryId);
                setJournalEntries(journalService.getEntriesForUser(user.id));
              }}
            />
          )}

          {activeTab === 'stats' && <StatsView walks={walks} />}

          {activeTab === 'profile' && (
            <ProfileView
              key={user.id}
              user={user}
              allUsers={allUsers}
              activeSection={profileSection}
              onChangeSection={setProfileSection}
              onUserUpdated={(updated) => refreshForUser(updated)}
              onSwitchUser={(uid) => {
                const switched = authService.switchUser(uid);
                if (switched) refreshForUser(switched);
              }}
              onLogout={() => {
                authService.logout();
                refreshForUser(null);
              }}
            />
          )}
        </div>
      </main>

      <OfflineIndicator />
    </div>
  );
}
