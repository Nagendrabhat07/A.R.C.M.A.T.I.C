import React, { Component, useCallback, useEffect, useReducer, useRef, useState, type ErrorInfo, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { ClerkProvider, useAuth, useClerk, useOAuth, useUser } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';

WebBrowser.maybeCompleteAuthSession();
import type { Project } from './src/types/backend';
import { fetchProjects, ProjectsRequestError } from './src/services/api/projects';
import { fetchProjectMonitoring } from './src/services/api/monitoring';
import { projectStreamService, type StreamStatus } from './src/services/socket/streamAdapter';
import { mapTelemetry, mapThreat } from './src/features/threats/eventMapping';
import { initialSecurityState, securityReducer } from './src/features/threats/reducer';
import type { NodeKey } from './src/features/topology/model';
import { TopologySceneView } from './src/features/topology/TopologyScene';
import ARMode from './src/features/ar/ARModeWrapper';
import { Screen, Card } from './src/ui/Screen';
import { colors } from './src/ui/theme';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

export default function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}

class AppErrorBoundary extends Component<{ children: ReactNode; onExit?: () => void }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the caught React failure visible in Android Logcat for diagnosis.
    // eslint-disable-next-line no-console
    console.error('ARCMATIC startup/render failure', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.center}>
          <Brand />
          <Text style={styles.title}>ARCMATIC could not open this screen</Text>
          <Text style={styles.body}>{this.state.error.message || 'An unexpected startup error occurred.'}</Text>
          <Text style={styles.small}>The error was recorded in the Android runtime log.</Text>
          {this.props.onExit && (
            <Pressable onPress={this.props.onExit} style={styles.primaryButton}>
              <Text style={styles.primaryText}>Return to dashboard</Text>
            </Pressable>
          )}
        </View>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  if (!publishableKey) return <SetupPending />;
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <StatusBar barStyle="light-content" />
      <AuthenticatedApp />
    </ClerkProvider>
  );
}

function SetupPending() {
  return (
    <View style={styles.center}>
      <Brand />
      <Text style={styles.title}>Sign-in is not configured</Text>
      <Text style={styles.body}>Add the Clerk publishable key to mobile-app/.env.local and enable Native API in the Clerk dashboard. No demo sign-in is provided.</Text>
      <Text style={styles.pending}>AUTHENTICATION SETUP REQUIRED</Text>
    </View>
  );
}

function SignInForm() {
  const clerk = useClerk();
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const { createdSessionId, setActive } = await startOAuthFlow();
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.message || err.message || 'Google sign-in was cancelled or failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailPassword = async () => {
    if (!email.trim() || !password || loading) return;
    setLoading(true);
    setError('');
    try {
      if (isSignUp) {
        const signUpAttempt = await clerk.client.signUp.create({
          emailAddress: email.trim(),
          password,
        });
        if (signUpAttempt.status === 'complete' && signUpAttempt.createdSessionId) {
          await clerk.setActive({ session: signUpAttempt.createdSessionId });
          return;
        }
        if (signUpAttempt.unverifiedFields?.includes('email_address')) {
          await clerk.client.signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
          setVerificationPending(true);
          return;
        }
        setError('Sign-up needs another verification step. Complete it on the hosted website.');
        return;
      }

      const signInAttempt = await clerk.client.signIn.create({
        identifier: email.trim(),
        password,
      });
      if (signInAttempt.status === 'complete' && signInAttempt.createdSessionId) {
        await clerk.setActive({ session: signInAttempt.createdSessionId });
        return;
      }
      if (signInAttempt.status === 'needs_first_factor') {
        const emailCodeFactor = signInAttempt.supportedFirstFactors?.find(
          (factor: any) => factor.strategy === 'email_code'
        );
        if (emailCodeFactor) {
          if (!('emailAddressId' in emailCodeFactor) || !emailCodeFactor.emailAddressId) {
            setError('The account email verification method is unavailable. Complete sign-in on the hosted website.');
            return;
          }
          await clerk.client.signIn.prepareFirstFactor({
            strategy: 'email_code',
            emailAddressId: emailCodeFactor.emailAddressId,
          });
          setVerificationPending(true);
          return;
        }
      }
      setError('Sign-in requires another verification method. Complete it on the hosted website.');
    } catch (err: any) {
      const code = err.errors?.[0]?.code;
      setError(
        code === 'form_identifier_not_found'
          ? 'No account was found for this email. Choose Create account only if you intend to register a new account.'
          : err.errors?.[0]?.longMessage || err.errors?.[0]?.message || err.message || 'Authentication failed. Check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!code.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      if (isSignUp) {
        const signUpAttempt = await clerk.client.signUp.attemptEmailAddressVerification({
          code: code.trim(),
        });
        if (signUpAttempt.status === 'complete' && signUpAttempt.createdSessionId) {
          await clerk.setActive({ session: signUpAttempt.createdSessionId });
        } else {
          setError('Verification incomplete. Complete any remaining step on the hosted website.');
        }
      } else {
        const signInAttempt = await clerk.client.signIn.attemptFirstFactor({
          strategy: 'email_code',
          code: code.trim(),
        });
        if (signInAttempt.status === 'complete' && signInAttempt.createdSessionId) {
          await clerk.setActive({ session: signInAttempt.createdSessionId });
        } else {
          setError('Verification incomplete. The account may require another factor.');
        }
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage || err.errors?.[0]?.message || err.message || 'Invalid or expired verification code. Request a new code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    setVerificationPending(false);
    setCode('');
    setError('');
  };

  return (
    <View style={styles.formContainer}>
      {error ? <Text style={styles.formError}>{error}</Text> : null}

      {/* Google OAuth Button */}
      <Pressable
        onPress={handleGoogleSignIn}
        disabled={loading}
        style={[styles.googleButton, loading && { opacity: 0.6 }]}
      >
        <Text style={styles.googleButtonText}>Continue with Google</Text>
      </Pressable>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR WITH EMAIL</Text>
        <View style={styles.dividerLine} />
      </View>

      {!verificationPending ? (
        <>
          <Text style={styles.formLabel}>EMAIL ADDRESS</Text>
          <TextInput
            style={styles.formInput}
            placeholder="user@example.com"
            placeholderTextColor="#4E7182"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Text style={[styles.formLabel, { marginTop: 10 }]}>PASSWORD</Text>
          <TextInput
            style={styles.formInput}
            placeholder="Password"
            placeholderTextColor="#4E7182"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry
            textContentType={isSignUp ? 'newPassword' : 'password'}
          />
          <Pressable onPress={handleEmailPassword} disabled={loading} style={[styles.primaryButton, { marginTop: 10 }, loading && { opacity: 0.6 }]}>
            {loading ? <ActivityIndicator color="#E5FAFC" /> : <Text style={styles.primaryText}>{isSignUp ? 'Create account' : 'Sign in'}</Text>}
          </Pressable>
          <Pressable onPress={() => { setIsSignUp((value) => !value); resetFlow(); }} disabled={loading}>
            <Text style={styles.changeEmailLink}>{isSignUp ? 'Already have an account? Sign in' : 'New to ARCMATIC? Create account'}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.otpInfo}>Email verification code sent to {email}</Text>
          <Text style={styles.formLabel}>6-DIGIT VERIFICATION CODE</Text>
          <TextInput
            style={[styles.formInput, { letterSpacing: 6, textAlign: 'center', fontSize: 20, fontWeight: '700' }]}
            placeholder="123456"
            placeholderTextColor="#4E7182"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <Pressable
            onPress={handleVerifyOtp}
            disabled={loading}
            style={[styles.primaryButton, { marginTop: 6 }, loading && { opacity: 0.6 }]}
          >
            {loading ? <ActivityIndicator color="#E5FAFC" /> : <Text style={styles.primaryText}>Verify & Continue</Text>}
          </Pressable>
          <Pressable onPress={() => { resetFlow(); setPassword(''); }}>
            <Text style={styles.changeEmailLink}>← Back to email and password</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function AuthenticatedApp() {
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  const { user } = useUser();
  const [authInitTimedOut, setAuthInitTimedOut] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [loadState, setLoadState] = useState<'idle' | 'loading' | 'error' | 'session-expired' | 'ready'>('idle');
  const [loadError, setLoadError] = useState('');
  const [section, setSection] = useState<'dashboard' | 'topology' | 'alerts'>('dashboard');
  const [showAR, setShowAR] = useState(false);
  const [selectedNode, setSelectedNode] = useState<NodeKey>('api');
  const [security, dispatchSecurity] = useReducer(securityReducer, initialSecurityState);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('unavailable');
  const [streamMessage, setStreamMessage] = useState('');
  const [monitorLoadState, setMonitorLoadState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [monitorError, setMonitorError] = useState('');
  const [monitorReload, setMonitorReload] = useState(0);
  const tokenProviderRef = useRef(getToken);
  const projectRequestRef = useRef<AbortController | null>(null);
  const projectRequestIdRef = useRef(0);
  const previousSectionRef = useRef(section);
  tokenProviderRef.current = getToken;

  useEffect(() => {
    if (isLoaded) {
      setAuthInitTimedOut(false);
      return;
    }
    const timeout = setTimeout(() => setAuthInitTimedOut(true), 15_000);
    return () => clearTimeout(timeout);
  }, [isLoaded]);

  const refreshProjects = useCallback(async () => {
    if (!isSignedIn || !user?.id) return;
    projectRequestRef.current?.abort();
    const controller = new AbortController();
    projectRequestRef.current = controller;
    const requestId = ++projectRequestIdRef.current;
    setLoadState('loading');
    setLoadError('');
    try {
      const items = await fetchProjects((options) => tokenProviderRef.current(options), { signal: controller.signal });
      if (controller.signal.aborted || requestId !== projectRequestIdRef.current) return;
      setProjects(items);
      setProject((current) => items.find((item) => item.projectId === current?.projectId) ?? items[0] ?? null);
      setLoadState('ready');
    } catch (error: unknown) {
      if (controller.signal.aborted || requestId !== projectRequestIdRef.current) return;
      setLoadError(error instanceof Error ? error.message : 'Could not load projects.');
      setLoadState(error instanceof ProjectsRequestError && error.kind === 'session-expired' ? 'session-expired' : 'error');
    } finally {
      if (requestId === projectRequestIdRef.current) projectRequestRef.current = null;
    }
  }, [isSignedIn, user?.id]);

  useEffect(() => {
    if (!isSignedIn || !user?.id) {
      projectRequestRef.current?.abort();
      projectRequestRef.current = null;
      projectRequestIdRef.current += 1;
      setProjects([]);
      setProject(null);
      setLoadState('idle');
      setLoadError('');
      return;
    }
    if (__DEV__) {
      // Helps compare the mobile and website Clerk identities without exposing any token.
      // eslint-disable-next-line no-console
      console.info('[auth-sync] Mobile Clerk user ID:', user.id);
    }
    void refreshProjects();
    return () => {
      projectRequestRef.current?.abort();
      projectRequestIdRef.current += 1;
    };
  }, [isSignedIn, user?.id, refreshProjects]);

  useEffect(() => {
    if (section === 'dashboard' && previousSectionRef.current !== 'dashboard' && isSignedIn) {
      void refreshProjects();
    }
    previousSectionRef.current = section;
  }, [section, isSignedIn, refreshProjects]);

  useEffect(() => () => projectRequestRef.current?.abort(), []);

  const selectProject = useCallback((selected: Project) => {
    if (project?.projectId !== selected.projectId) dispatchSecurity({ type: 'clear' });
    setProject(selected);
  }, [project?.projectId]);

  useEffect(() => {
    if (!project) {
      setStreamStatus('unavailable');
      setStreamMessage('Select a project to check its monitor access.');
      return;
    }
    return projectStreamService.connect(project.projectId, (options) => tokenProviderRef.current(options), {
      onStatus: (status, message) => {
        setStreamStatus(status);
        setStreamMessage(message ?? '');
      },
      onThreat: (event) => {
        if (!event || typeof event !== 'object' || !('app_id' in event) || event.app_id !== project.projectId) return;
        const threat = mapThreat(event);
        if (threat) dispatchSecurity({ type: 'threat', payload: threat });
      },
      onTelemetry: (event) => {
        const telemetry = mapTelemetry(event);
        if (telemetry?.app_id === project.projectId) dispatchSecurity({ type: 'telemetry', payload: telemetry });
      }
    });
  }, [project?.projectId]);

  useEffect(() => {
    if (!project || !isSignedIn) {
      setMonitorLoadState('idle');
      setMonitorError('');
      return;
    }
    const controller = new AbortController();
    let active = true;
    dispatchSecurity({ type: 'clear' });
    setMonitorLoadState('loading');
    setMonitorError('');
    void fetchProjectMonitoring(project.projectId, (options) => tokenProviderRef.current(options), { signal: controller.signal })
      .then((snapshot) => {
        if (!active || controller.signal.aborted) return;
        dispatchSecurity({ type: 'hydrate', telemetry: snapshot.telemetry[0] ?? null, threats: snapshot.threats });
        setMonitorLoadState('ready');
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setMonitorError(error instanceof Error ? error.message : 'Could not load monitoring data.');
        setMonitorLoadState('error');
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [project?.projectId, isSignedIn, monitorReload]);

  if (!isLoaded) {
    return (
      <View style={styles.center}>
        {authInitTimedOut ? (
          <>
            <Brand />
            <Text style={styles.title}>Sign-in could not initialize</Text>
            <Text style={styles.body}>Authentication is taking too long. Check your connection and reopen ARCMATIC. The app does not need the monitoring backend to show this screen.</Text>
          </>
        ) : (
          <>
            <ActivityIndicator color={colors.cyan} />
            <Text style={styles.body}>Preparing ARCMATIC…</Text>
          </>
        )}
      </View>
    );
  }

  if (!isSignedIn) {
    return (
      <View style={styles.auth}>
        <Brand />
        <Text style={styles.authTitle}>Security, in your space.</Text>
        <Text style={styles.body}>Sign in with your ARCMATIC account to view its projects.</Text>
        <View style={styles.authCard}>
          <SignInForm />
        </View>
        <Text style={styles.small}>Protected by your ARCMATIC Clerk sign-in.</Text>
      </View>
    );
  }

  if (showAR) {
    const activeThreat = security.threats[0];
    return (
      <AppErrorBoundary onExit={() => setShowAR(false)}>
        <ARMode
          alertNode={activeThreat?.visualizationNode ?? null}
          projectId={project?.projectId ?? null}
          projectName={project?.appName ?? null}
          projects={projects}
          projectLoadState={loadState === 'session-expired' ? 'error' : loadState}
          onSelectProject={(projectId) => {
            const selectedProject = projects.find((item) => item.projectId === projectId);
            if (selectedProject) selectProject(selectedProject);
          }}
          threatDetails={
            activeThreat
              ? {
                  attack_type: activeThreat.attack_type,
                  severity: activeThreat.severity,
                  confidence: activeThreat.confidence
                }
              : null
          }
          onExit={() => setShowAR(false)}
          onOpenSecondary={(target) => {
            setSection(target);
            setShowAR(false);
          }}
        />
      </AppErrorBoundary>
    );
  }

  return (
    <View style={styles.app}>
      <View style={styles.header}>
        <Brand compact />
        <View style={styles.headerRight}>
          <Pressable onPress={() => setShowAR(true)} style={styles.returnToARButton} accessibilityRole="button">
            <Text style={styles.returnToARText}>AR EXPERIENCE</Text>
          </Pressable>
          <View style={styles.onlinePill}>
            <View style={[styles.dot, { backgroundColor: streamStatus === 'connected' ? colors.cyan : colors.amber }]} />
            <Text style={styles.onlineText}>{streamStatus === 'connected' ? 'LIVE MONITOR' : streamStatus.toUpperCase()}</Text>
          </View>
          <Pressable onPress={() => signOut()} accessibilityLabel="Sign out">
            <Text style={styles.signOut}>Exit</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.projectLine}>
        <Text style={styles.projectLabel}>MONITORING PROJECT</Text>
        <Text style={styles.projectName} numberOfLines={1}>
          {project?.appName ?? (loadState === 'loading' ? 'Loading projects…' : 'No project selected')}
        </Text>
        {project && <Text style={styles.small} numberOfLines={1}>Project ID · {project.projectId}</Text>}
      </View>
      <View style={styles.tabs}>
        {(['dashboard', 'topology', 'alerts'] as const).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setSection(tab)}
            style={[styles.tab, section === tab && styles.tabActive]}
          >
            <Text style={[styles.tabText, section === tab && styles.tabTextActive]}>
              {tab === 'alerts' ? `Threats${security.threats.length ? ` ${security.threats.length}` : ''}` : tab[0].toUpperCase() + tab.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
      {section === 'dashboard' && (
        <Dashboard
          project={project}
          projects={projects}
          onSelectProject={selectProject}
          onRefresh={refreshProjects}
          loadState={loadState}
          loadError={loadError}
          streamStatus={streamStatus}
          streamMessage={streamMessage}
          telemetry={security.telemetry}
          threatCount={security.threats.length}
          monitorLoadState={monitorLoadState}
          monitorError={monitorError}
          onRetryMonitoring={() => setMonitorReload((value) => value + 1)}
        />
      )}
      {section === 'topology' && (
        <Topology
          project={project}
          alertNode={security.threats[0]?.visualizationNode ?? null}
          onOpenAR={() => setShowAR(true)}
          onSelectNode={setSelectedNode}
          selectedNode={selectedNode}
        />
      )}
      {section === 'alerts' && <Threats threats={security.threats} />}
      <Text style={styles.footer}>ARCMATIC · THREAT DETECTION ≠ CONFIRMED COMPROMISE</Text>
    </View>
  );
}

function Dashboard({ project, projects, onSelectProject, onRefresh, loadState, loadError, streamStatus, streamMessage, telemetry, threatCount, monitorLoadState, monitorError, onRetryMonitoring }: { project: Project | null; projects: Project[]; onSelectProject: (p: Project) => void; onRefresh: () => void; loadState: 'idle' | 'loading' | 'error' | 'session-expired' | 'ready'; loadError: string; streamStatus: StreamStatus; streamMessage: string; telemetry: ReturnType<typeof mapTelemetry>; threatCount: number; monitorLoadState: 'idle' | 'loading' | 'ready' | 'error'; monitorError: string; onRetryMonitoring: () => void }) {
  const securityTelemetry = telemetry?.security_telemetry ?? {};
  const cpuLoad = toMetric(securityTelemetry.cpu_load);
  const packetRate = toMetric(securityTelemetry.packet_rate);
  const lastUpdate = telemetry ? new Date(telemetry.timestamp).toLocaleTimeString() : '—';
  return (
    <Screen>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>SECURITY OVERVIEW</Text>
        <Text style={styles.headingTitle}>Your operations</Text>
        <Text style={styles.body}>{project ? `${project.appName} · ${project.projectId}` : 'Select a project to view its monitoring data.'}</Text>
        <Pressable onPress={onRefresh} disabled={loadState === 'loading'} accessibilityRole="button" style={[styles.returnToARButton, { alignSelf: 'flex-start', marginTop: 8 }, loadState === 'loading' && { opacity: 0.55 }]}>
          <Text style={styles.returnToARText}>{loadState === 'loading' ? 'LOADING PROJECTS…' : loadState === 'error' || loadState === 'session-expired' ? 'RETRY PROJECT REQUEST' : 'REFRESH PROJECTS'}</Text>
        </Pressable>
      </View>
      {loadState === 'error' && <Notice title="REQUEST FAILED" body={loadError} />}
      {loadState === 'session-expired' && <Notice title="SESSION EXPIRED" body={loadError} />}
      {loadState === 'loading' && (
        <Card>
          <ActivityIndicator color={colors.cyan} />
          <Text style={styles.body}>Loading your projects…</Text>
        </Card>
      )}
      {loadState === 'ready' && projects.length === 0 && <Notice title="No projects yet" body="This account does not have any ARCMATIC projects." />}
      {projects.length > 1 && (
        <Card>
          <Text style={styles.cardTitle}>SELECT PROJECT</Text>
          <View style={styles.projectChoices}>
            {projects.map((item) => (
              <Pressable
                key={item.projectId}
                onPress={() => onSelectProject(item)}
                style={[styles.choice, item.projectId === project?.projectId && styles.choiceActive]}
              >
                <Text style={styles.choiceText}>{item.appName}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}
      <View style={styles.metricGrid}>
        <Metric label="CPU LOAD" value={cpuLoad === null ? '—' : `${cpuLoad}%`} hint={telemetry ? 'Latest project sample' : 'No telemetry received'} />
        <Metric label="REQUEST RATE" value={packetRate === null ? '—' : `${packetRate}/s`} hint={telemetry ? 'Latest project sample' : 'No telemetry received'} />
        <Metric label="THREAT EVENTS" value={String(threatCount)} hint={monitorLoadState === 'loading' ? 'Loading history' : 'Stored detections'} />
        <Metric label="LAST UPDATE" value={lastUpdate} hint={telemetry ? 'Latest telemetry sample' : 'No telemetry received'} />
      </View>
      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>LIVE CONNECTION</Text>
          <Text style={styles.statusWarning}>{streamStatus.toUpperCase()}</Text>
        </View>
        <Text style={styles.body}>{streamMessage || 'The secure mobile monitor authorization is unavailable.'}</Text>
        <Text style={styles.small}>Project access and live monitoring use your Clerk session. The service only returns data for projects you own.</Text>
        {monitorLoadState === 'loading' && <Text style={styles.small}>Loading recent project telemetry…</Text>}
        {monitorLoadState === 'error' && <Notice title="MONITORING UNAVAILABLE" body={monitorError} />}
        <Pressable onPress={onRetryMonitoring} accessibilityRole="button" style={[styles.returnToARButton, { alignSelf: 'flex-start', marginTop: 8 }]}>
          <Text style={styles.returnToARText}>REFRESH MONITORING DATA</Text>
        </Pressable>
      </Card>
      <Card>
        <Text style={styles.cardTitle}>RECENT SECURITY EVENTS</Text>
        {threatCount === 0 ? <Text style={styles.empty}>No stored detections for this project.</Text> : <Text style={styles.body}>{threatCount} stored detection{threatCount === 1 ? '' : 's'} loaded.</Text>}
      </Card>
    </Screen>
  );
}

function Topology({ project, alertNode, onOpenAR, onSelectNode, selectedNode }: { project: Project | null; alertNode: NodeKey | null; onOpenAR: () => void; onSelectNode: (node: NodeKey) => void; selectedNode: NodeKey }) {
  return (
    <Screen contentStyle={{ flex: 1 }}>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>LOGICAL 3D PREVIEW (NON-AR)</Text>
        <Text style={styles.headingTitle}>Infrastructure map</Text>
        <Text style={styles.body}>An on-screen 3D model for {project?.appName ?? 'your project'}. Open the camera-based AR experience to scan and place this topology on a real surface.</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open AR experience"
        onPress={onOpenAR}
        style={styles.arEntryButton}
      >
        <Text style={styles.arEntryButtonText}>OPEN AR EXPERIENCE</Text>
      </Pressable>
      <TopologySceneView alertNode={alertNode} onSelect={onSelectNode} />
      <Card>
        <Text style={styles.cardTitle}>NODE DETAILS</Text>
        <Text style={styles.nodeName}>
          {({ application: 'Application / Frontend', api: 'API Gateway', database: 'Database', ml: 'ML Service' })[selectedNode]}
        </Text>
        <Text style={styles.body}>Logical component · backend status unavailable</Text>
        <Text style={styles.small}>This map is a configured logical representation. The backend does not report discovered infrastructure services.</Text>
      </Card>
    </Screen>
  );
}

function Threats({ threats }: { threats: Array<{ attack_type?: string; severity?: string; confidence?: number; timestamp?: string; receivedAt: string }> }) {
  if (!threats.length) {
    return (
      <Screen>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>DETECTIONS</Text>
          <Text style={styles.headingTitle}>Threat events</Text>
        </View>
        <Card>
          <Text style={styles.cardTitle}>NO ALERTS RECEIVED</Text>
          <Text style={styles.body}>No stored detections have been recorded for the selected project.</Text>
        </Card>
      </Screen>
    );
  }
  return (
    <Screen>
      <Text style={styles.headingTitle}>Threat events</Text>
      {threats.map((t, i) => (
        <Card key={`${t.timestamp ?? t.receivedAt}-${i}`}>
          <Text style={styles.statusCritical}>{t.severity ?? 'DETECTED'}</Text>
          <Text style={styles.nodeName}>{t.attack_type ?? 'Threat detected'}</Text>
          <Text style={styles.body}>Confidence: {t.confidence === undefined ? 'Not supplied' : `${Math.round(t.confidence * 100)}%`} · {t.timestamp ?? t.receivedAt}</Text>
        </Card>
      ))}
    </Screen>
  );
}

function toMetric(value: unknown): number | null {
  const numeric = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(numeric) ? Math.round(numeric * 100) / 100 : null;
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricHint}>{hint}</Text>
    </Card>
  );
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <Card>
      <Text style={styles.nodeName}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </Card>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.brand}>
      <View style={styles.brandMark}>
        <Text style={styles.brandMarkText}>A</Text>
      </View>
      <View>
        <Text style={styles.brandName}>ARCMATIC</Text>
        {!compact && <Text style={styles.brandSub}>SPATIAL SECURITY OPERATIONS</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 48, paddingBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.panel, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#E0F2FE', borderColor: '#BAE6FD', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.cyan, fontWeight: '800', fontSize: 17 },
  brandName: { color: colors.text, letterSpacing: 0.4, fontWeight: '800', fontSize: 14 },
  brandSub: { color: colors.quiet, letterSpacing: 0.5, fontSize: 8, marginTop: 4 },
  projectLine: { paddingHorizontal: 20, paddingVertical: 13, backgroundColor: colors.panel, borderBottomWidth: 1, borderBottomColor: colors.border },
  projectLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  projectName: { color: colors.text, fontWeight: '700', fontSize: 17, marginTop: 4 },
  onlinePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 16, backgroundColor: '#F0F9FF' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  onlineText: { color: colors.cyan, fontSize: 9, fontWeight: '700' },
  signOut: { color: colors.muted, fontSize: 12, padding: 8 },
  returnToARButton: { borderRadius: 9, borderWidth: 1, borderColor: colors.cyan, backgroundColor: colors.cyan, paddingHorizontal: 11, paddingVertical: 9 },
  returnToARText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: colors.panel, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8, backgroundColor: 'transparent', borderWidth: 1, borderColor: 'transparent' },
  tabActive: { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' },
  tabText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: colors.cyan },
  heading: { gap: 5, marginBottom: 3 },
  eyebrow: { color: colors.cyan, fontSize: 11, fontWeight: '700' },
  headingTitle: { color: colors.text, fontSize: 25, fontWeight: '700', marginTop: 2 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 5 },
  cardTitle: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 12 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { width: '48%', flexGrow: 1, padding: 14, minHeight: 112 },
  metricLabel: { color: colors.muted, fontWeight: '600', fontSize: 11 },
  metricValue: { color: colors.text, fontWeight: '700', fontSize: 25, marginTop: 8 },
  metricHint: { color: colors.muted, fontSize: 11, marginTop: 5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusWarning: { color: colors.amber, fontSize: 11, fontWeight: '700' },
  statusCritical: { color: colors.red, fontSize: 11, fontWeight: '700' },
  small: { color: colors.quiet, fontSize: 11, lineHeight: 17, marginTop: 11 },
  empty: { color: colors.quiet, fontSize: 13, paddingVertical: 6 },
  projectChoices: { gap: 8 },
  choice: { borderRadius: 9, padding: 12, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border },
  choiceActive: { borderColor: colors.cyan, backgroundColor: '#F0F9FF' },
  choiceText: { color: colors.text, fontSize: 13 },
  nodeName: { color: colors.text, fontWeight: '700', fontSize: 17, marginBottom: 5 },
  primaryButton: { minHeight: 50, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  primaryText: { color: '#FFFFFF', fontWeight: '700' },
  arEntryButton: { minHeight: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cyan },
  arEntryButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  footer: { color: colors.quiet, textAlign: 'center', fontSize: 10, paddingVertical: 10 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 26, backgroundColor: colors.bg, gap: 14 },
  title: { color: colors.text, fontSize: 24, textAlign: 'center', fontWeight: '700' },
  pending: { color: colors.amber, fontSize: 10, letterSpacing: 1.3, fontWeight: '700', marginTop: 8 },
  auth: { flex: 1, padding: 22, paddingTop: 65, backgroundColor: colors.bg },
  authTitle: { color: colors.text, fontWeight: '700', fontSize: 28, marginTop: 32 },
  authCard: { borderRadius: 14, marginTop: 24, padding: 20, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border },
  formContainer: { gap: 12 },
  formLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  formInput: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 14, paddingVertical: 12, color: colors.text, fontSize: 14 },
  formError: { color: colors.red, fontSize: 12, marginBottom: 4 },
  googleButton: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 16 },
  googleButtonText: { color: '#1F2937', fontWeight: '700', fontSize: 14 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.muted, fontSize: 10, fontWeight: '600', marginHorizontal: 10 },
  otpInfo: { color: colors.cyan, fontSize: 13, marginBottom: 2 },
  changeEmailLink: { color: colors.cyan, fontSize: 12, textAlign: 'center', marginTop: 10, textDecorationLine: 'underline' }
});
