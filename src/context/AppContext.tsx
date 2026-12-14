/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import { db, auth } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  getDocs,
  setDoc,
  doc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  limit,
  startAfter,
  where,
  Timestamp
} from "firebase/firestore";
import {
  User,
  Client,
  Director,
  Shareholder,
  Matter,
  Task,
  SubTask,
  ApprovalLog,
  Billing,
  Role,
  Location,
  Department,
  ActivityLog
} from "../types";
import {
  SEED_USERS,
  SEED_CLIENTS,
  SEED_MATTERS,
  SEED_TASKS,
  SEED_BILLINGS,
  SEED_DIRECTORS,
  SEED_SHAREHOLDERS
} from "../data/seedData";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface AppContextType {
  currentUser: User | null;
  firebaseUser: any;
  signOutUser: () => Promise<void>;
  users: User[];
  clients: Client[];
  directors: Director[];
  shareholders: Shareholder[];
  matters: Matter[];
  tasks: Task[];
  subtasks: SubTask[];
  approvalLogs: ApprovalLog[];
  billings: Billing[];
  isCloudConnected: boolean;
  isLoading: boolean;
  activeView: string;
  setActiveView: (view: string) => void;
  selectedClientId: string | null;
  setSelectedClientId: (id: string | null) => void;
  selectedMatterId: string | null;
  setSelectedMatterId: (id: string | null) => void;

  // Persona
  switchUserRole: (role: Role) => void;
  resetToSeeds: () => Promise<void>;

  // CRUD
  saveUser: (user: User) => Promise<void>;
  saveClient: (client: Client) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  saveDirector: (director: Director) => Promise<void>;
  deleteDirector: (id: string) => Promise<void>;
  saveShareholder: (sh: Shareholder) => Promise<void>;
  deleteShareholder: (id: string) => Promise<void>;
  saveMatter: (matter: Matter) => Promise<void>;
  deleteMatter: (id: string) => Promise<void>;
  saveTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  saveSubTask: (sub: SubTask) => Promise<void>;
  deleteSubTask: (id: string) => Promise<void>;
  saveBilling: (billing: Billing) => Promise<void>;
  deleteBilling: (id: string) => Promise<void>;
  saveApprovalLog: (log: ApprovalLog) => Promise<void>;
  logActivity: (actionType: string, description: string, taskId?: string, clientName?: string) => Promise<void>;
  fetchActivityLogs: (
    limitAmount: number,
    lastVisibleDoc?: any,
    filters?: { taskId?: string; userId?: string; actionType?: string; startDate?: string; endDate?: string }
  ) => Promise<{ logs: ActivityLog[]; lastVisible: any; hasMore: boolean }>;
  fetchCompletedTasks: (
    limitAmount: number,
    lastVisibleDoc?: any,
    filters?: { clientId?: string; search?: string; month?: string; department?: string; category?: string }
  ) => Promise<{ tasks: Task[]; lastVisible: any; hasMore: boolean }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside an AppProvider");
  return context;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [directors, setDirectors] = useState<Director[]>([]);
  const [shareholders, setShareholders] = useState<Shareholder[]>([]);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subtasks, setSubtasks] = useState<SubTask[]>([]);
  const [approvalLogs, setApprovalLogs] = useState<ApprovalLog[]>([]);
  const [billings, setBillings] = useState<Billing[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [activeView, setActiveView] = useState("Dashboard");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedMatterId, setSelectedMatterId] = useState<string | null>(null);

  // Load cache in case Firestore is empty or blocked
  const loadLocalCache = () => {
    try {
      const getLocal = <T,>(key: string, backup: T[]): T[] => {
        const item = localStorage.getItem(`cos_${key}`);
        return item ? JSON.parse(item) : backup;
      };

      const cachedUsers = getLocal<User>("users", SEED_USERS);
      const cachedClients = getLocal<Client>("clients", SEED_CLIENTS);
      const cachedDirectors = getLocal<Director>("directors", SEED_DIRECTORS);
      const cachedShareholders = getLocal<Shareholder>("shareholders", SEED_SHAREHOLDERS);
      const cachedMatters = getLocal<Matter>("matters", SEED_MATTERS);
      const cachedTasks = getLocal<Task>("tasks", SEED_TASKS);
      const cachedBillings = getLocal<Billing>("billings", SEED_BILLINGS);
      
      const cachedSubs = getLocal<SubTask>("subtasks", []);
      const cachedLogs = getLocal<ApprovalLog>("approvalLogs", []);

      setUsers(cachedUsers);
      setClients(cachedClients);
      setDirectors(cachedDirectors);
      setShareholders(cachedShareholders);
      setMatters(cachedMatters);
      setTasks(cachedTasks);
      setSubtasks(cachedSubs);
      setApprovalLogs(cachedLogs);
      setBillings(cachedBillings);

      // Default to Amit Sharma (Head)
      const cachedActiveUserId = localStorage.getItem("cos_active_user_id") || "user_head_1";
      const matched = cachedUsers.find(u => u.id === cachedActiveUserId) || cachedUsers[0];
      setCurrentUser(matched || null);
    } catch (e) {
      console.error("Local cache load error", e);
    }
  };

  const saveLocalCache = (key: string, data: any) => {
    try {
      localStorage.setItem(`cos_${key}`, JSON.stringify(data));
    } catch (e) {
      console.error("Local cache save error", e);
    }
  };

  // Sync with Firestore
  useEffect(() => {
    loadLocalCache();

    let unsubUsers: any = null;
    let unsubClients: any = null;
    let unsubDocs: any = null;
    let unsubShare: any = null;
    let unsubMatt: any = null;
    let unsubTask: any = null;
    let unsubSub: any = null;
    let unsubLogs: any = null;
    let unsubBill: any = null;

    const setupListeners = async () => {
      try {
        setIsLoading(true);

        // Verification call
        const userSnapshot = await getDocs(collection(db, "cs_users"));
        setIsCloudConnected(true);

        if (userSnapshot.empty) {
          // Empty DB, seed the cloud from SEED values!
          const batchSeeds = async () => {
            for (const u of SEED_USERS) await setDoc(doc(db, "cs_users", u.id), u);
            for (const c of SEED_CLIENTS) await setDoc(doc(db, "cs_clients", c.id), c);
            for (const d of SEED_DIRECTORS) await setDoc(doc(db, "cs_directors", d.id), d);
            for (const s of SEED_SHAREHOLDERS) await setDoc(doc(db, "cs_shareholders", s.id), s);
            for (const m of SEED_MATTERS) await setDoc(doc(db, "cs_matters", m.id), m);
            for (const t of SEED_TASKS) await setDoc(doc(db, "cs_tasks", t.id), t);
            for (const b of SEED_BILLINGS) await setDoc(doc(db, "cs_billings", b.id), b);
          };
          await batchSeeds();
        }

        // Live subscriptions
        unsubUsers = onSnapshot(collection(db, "cs_users"), (sn) => {
          const list = sn.docs.map(d => d.data() as User);
          setUsers(list);
          saveLocalCache("users", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_users");
        });

        unsubClients = onSnapshot(collection(db, "cs_clients"), (sn) => {
          const list = sn.docs.map(d => d.data() as Client);
          setClients(list);
          saveLocalCache("clients", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_clients");
        });

        unsubDocs = onSnapshot(collection(db, "cs_directors"), (sn) => {
          const list = sn.docs.map(d => d.data() as Director);
          setDirectors(list);
          saveLocalCache("directors", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_directors");
        });

        unsubShare = onSnapshot(collection(db, "cs_shareholders"), (sn) => {
          const list = sn.docs.map(d => d.data() as Shareholder);
          setShareholders(list);
          saveLocalCache("shareholders", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_shareholders");
        });

        unsubMatt = onSnapshot(collection(db, "cs_matters"), (sn) => {
          const list = sn.docs.map(d => d.data() as Matter);
          setMatters(list);
          saveLocalCache("matters", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_matters");
        });

        unsubTask = onSnapshot(collection(db, "cs_tasks"), (sn) => {
          const list = sn.docs.map(d => d.data() as Task);
          setTasks(list);
          saveLocalCache("tasks", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_tasks");
        });

        unsubSub = onSnapshot(collection(db, "cs_subtasks"), (sn) => {
          const list = sn.docs.map(d => d.data() as SubTask);
          setSubtasks(list);
          saveLocalCache("subtasks", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_subtasks");
        });

        unsubLogs = onSnapshot(collection(db, "cs_approvalLogs"), (sn) => {
          const list = sn.docs.map(d => d.data() as ApprovalLog);
          setApprovalLogs(list);
          saveLocalCache("approvalLogs", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_approvalLogs");
        });

        unsubBill = onSnapshot(collection(db, "cs_billings"), (sn) => {
          const list = sn.docs.map(d => d.data() as Billing);
          setBillings(list);
          saveLocalCache("billings", list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, "cs_billings");
        });

      } catch (err) {
        console.warn("Could not bind Firestore listeners. Running in offline/sandboxed state:", err);
        setIsCloudConnected(false);
      } finally {
        setIsLoading(false);
      }
    };

    // Only bind Firestore listeners once the user is authenticated, so reads
    // pass the shared project's rules (which require sign-in).
    let started = false;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setFirebaseUser(fbUser);
        if (!started) {
          started = true;
          setupListeners();
        }
      } else {
        setFirebaseUser(null);
        setIsLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubUsers) unsubUsers();
      if (unsubClients) unsubClients();
      if (unsubDocs) unsubDocs();
      if (unsubShare) unsubShare();
      if (unsubMatt) unsubMatt();
      if (unsubTask) unsubTask();
      if (unsubSub) unsubSub();
      if (unsubLogs) unsubLogs();
      if (unsubBill) unsubBill();
    };
  }, []);

  // Reactive synchronization of active user reference with authenticated email and users list.
  // This completely resolves race conditions between Firebase Auth state and Firestore snapshot loading.
  // It also automatically provisions Admin profiles for whitelisted users upon login.
  useEffect(() => {
    let activeEmail = firebaseUser?.email;
    if (firebaseUser && firebaseUser.isAnonymous) {
      activeEmail = localStorage.getItem("cos_direct_email");
    }
    if (activeEmail) {
      const emailLower = activeEmail.toLowerCase().trim();
      const matched = users.find(u => u.email.toLowerCase() === emailLower);
      if (matched) {
        setCurrentUser(matched);
      } else {
        const isAdminEmail = 
          emailLower === "avinashcstool@gmail.com" || 
          emailLower === "avinashrao333@gmail.com" || 
          emailLower === "casambhavmehrotra@gmail.com";

        if (isAdminEmail) {
          // Auto-provision admin profile if not already in list
          const exists = users.some(u => u.email.toLowerCase() === emailLower);
          if (!exists) {
            const adminName = emailLower === "avinashcstool@gmail.com" 
              ? "AVINASH CS TOOL" 
              : emailLower === "avinashrao333@gmail.com"
                ? "AVINASH RAO"
                : "SAMBHAV MEHROTRA";

            const newUser: User = {
              id: firebaseUser?.uid || `user_auto_${Date.now()}`,
              fullName: adminName,
              email: emailLower,
              mobile: "+91 9999911111",
              location: Location.Noida,
              role: Role.Head,
              status: "Active",
              dateOfJoining: new Date().toISOString().split("T")[0],
              department: Department.Secretarial,
              skillTags: ["Admin", "Control"],
              capacityScore: 100,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              isConfirmed: true
            };

            if (isCloudConnected) {
              setDoc(doc(db, "cs_users", newUser.id), newUser)
                .then(() => {
                  setCurrentUser(newUser);
                })
                .catch((err) => {
                  console.error("Auto-provision of admin profile failed:", err);
                  setCurrentUser(newUser);
                });
            } else {
              const nextList = [...users, newUser];
              setUsers(nextList);
              setCurrentUser(newUser);
              saveLocalCache("users", nextList);
            }
          }
        } else {
          setCurrentUser(null);
        }
      }
    } else {
      const activeId = localStorage.getItem("cos_active_user_id") || "user_head_1";
      const matched = users.find(u => u.id === activeId) || users[0];
      setCurrentUser(matched || null);
    }
  }, [firebaseUser, users, isCloudConnected]);

  // Real Firebase sign-out: ends the session and clears the simulated user.
  const signOutUser = async () => {
    try { await signOut(auth); } catch (e) { console.error("signOut failed", e); }
    setCurrentUser(null);
    setFirebaseUser(null);
    try { localStorage.removeItem("cos_active_user_id"); } catch {}
    try { localStorage.removeItem("cos_sandbox_email"); } catch {}
    try { localStorage.removeItem("cos_direct_email"); } catch {}
  };

  // Switches active role instantly for demo/use review
  const switchUserRole = (role: Role) => {
    const matched = users.find(u => u.role === role);
    if (matched) {
      setCurrentUser(matched);
      localStorage.setItem("cos_active_user_id", matched.id);
    } else {
      // Setup temporary placeholder user
      const id = `user_${role.toLowerCase()}_temp`;
      const tempUser: User = {
        id,
        fullName: `Temporary ${role}`,
        email: `${role.toLowerCase().replace(/\s+/g, "")}@startupmovers.co`,
        mobile: "+91 9999988888",
        location: Location.Noida,
        role: role,
        status: "Active",
        dateOfJoining: "2026-06-19",
        department: Department.Secretarial,
        skillTags: [],
        capacityScore: 80,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      saveUser(tempUser).then(() => {
        setCurrentUser(tempUser);
        localStorage.setItem("cos_active_user_id", id);
      });
    }
  };

  const resetToSeeds = async () => {
    setIsLoading(true);
    try {
      if (isCloudConnected) {
        // Clear collections then re-populate, preserving only the active logged-in admin user to prevent logout
        for (const u of users) {
          if (currentUser && u.id === currentUser.id) {
            continue;
          }
          await deleteDoc(doc(db, "cs_users", u.id));
        }
        for (const c of clients) await deleteDoc(doc(db, "cs_clients", c.id));
        for (const d of directors) await deleteDoc(doc(db, "cs_directors", d.id));
        for (const s of shareholders) await deleteDoc(doc(db, "cs_shareholders", s.id));
        for (const m of matters) await deleteDoc(doc(db, "cs_matters", m.id));
        for (const t of tasks) await deleteDoc(doc(db, "cs_tasks", t.id));
        for (const b of billings) await deleteDoc(doc(db, "cs_billings", b.id));
        for (const s of subtasks) await deleteDoc(doc(db, "cs_subtasks", s.id));
        for (const l of approvalLogs) await deleteDoc(doc(db, "cs_approvalLogs", l.id));

        for (const u of SEED_USERS) {
          if (currentUser && u.id === currentUser.id) continue;
          await setDoc(doc(db, "cs_users", u.id), u);
        }
        for (const c of SEED_CLIENTS) await setDoc(doc(db, "cs_clients", c.id), c);
        for (const d of SEED_DIRECTORS) await setDoc(doc(db, "cs_directors", d.id), d);
        for (const s of SEED_SHAREHOLDERS) await setDoc(doc(db, "cs_shareholders", s.id), s);
        for (const m of SEED_MATTERS) await setDoc(doc(db, "cs_matters", m.id), m);
        for (const t of SEED_TASKS) await setDoc(doc(db, "cs_tasks", t.id), t);
        for (const b of SEED_BILLINGS) await setDoc(doc(db, "cs_billings", b.id), b);
      } else {
        // Local resets
        localStorage.clear();
        loadLocalCache();
      }
    } catch (e) {
      console.error("Re-seeding failed", e);
    } finally {
      setIsLoading(false);
    }
  };

  // CRUD Implementations
  const saveUser = async (user: User) => {
    const updated = { ...user, updatedAt: new Date().toISOString() };
    if (isCloudConnected) {
      await setDoc(doc(db, "cs_users", user.id), updated);
    } else {
      const nextList = users.some(u => u.id === user.id)
        ? users.map(u => u.id === user.id ? updated : u)
        : [...users, updated];
      setUsers(nextList);
      saveLocalCache("users", nextList);
    }
  };

  const saveClient = async (client: Client) => {
    const updated = { ...client, updatedAt: new Date().toISOString() };
    const exists = clients.some(c => c.id === client.id);
    if (isCloudConnected) {
      await setDoc(doc(db, "cs_clients", client.id), updated);
    } else {
      const nextList = clients.some(c => c.id === client.id)
        ? clients.map(c => c.id === client.id ? updated : c)
        : [...clients, updated];
      setClients(nextList);
      saveLocalCache("clients", nextList);
    }

    const action = exists ? "Client Saved" : "Client Created";
    const desc = exists 
      ? `Modified client profile for ${client.companyName}` 
      : `Registered new client company ${client.companyName} (${client.pan})`;
    await logActivity(action, desc, undefined, client.companyName);
  };

  const deleteClient = async (id: string) => {
    const client = clients.find(c => c.id === id);
    const clientName = client ? client.companyName : "Unknown Client";
    if (isCloudConnected) {
      await deleteDoc(doc(db, "cs_clients", id));
    } else {
      const nextList = clients.filter(c => c.id !== id);
      setClients(nextList);
      saveLocalCache("clients", nextList);
    }
    await logActivity("Deleted", `Removed client company ${clientName}`, undefined, clientName);
  };

  const saveDirector = async (director: Director) => {
    if (isCloudConnected) {
      await setDoc(doc(db, "cs_directors", director.id), director);
    } else {
      const nextList = directors.some(d => d.id === director.id)
        ? directors.map(d => d.id === director.id ? director : d)
        : [...directors, director];
      setDirectors(nextList);
      saveLocalCache("directors", nextList);
    }
  };

  const deleteDirector = async (id: string) => {
    if (isCloudConnected) {
      await deleteDoc(doc(db, "cs_directors", id));
    } else {
      const nextList = directors.filter(d => d.id !== id);
      setDirectors(nextList);
      saveLocalCache("directors", nextList);
    }
  };

  const saveShareholder = async (sh: Shareholder) => {
    if (isCloudConnected) {
      await setDoc(doc(db, "cs_shareholders", sh.id), sh);
    } else {
      const nextList = shareholders.some(s => s.id === sh.id)
        ? shareholders.map(s => s.id === sh.id ? sh : s)
        : [...shareholders, sh];
      setShareholders(nextList);
      saveLocalCache("shareholders", nextList);
    }
  };

  const deleteShareholder = async (id: string) => {
    if (isCloudConnected) {
      await deleteDoc(doc(db, "cs_shareholders", id));
    } else {
      const nextList = shareholders.filter(s => s.id !== id);
      setShareholders(nextList);
      saveLocalCache("shareholders", nextList);
    }
  };

  const saveMatter = async (matter: Matter) => {
    const updated = { ...matter, updatedAt: new Date().toISOString() };
    if (isCloudConnected) {
      await setDoc(doc(db, "cs_matters", matter.id), updated);
    } else {
      const nextList = matters.some(m => m.id === matter.id)
        ? matters.map(m => m.id === matter.id ? updated : m)
        : [...matters, updated];
      setMatters(nextList);
      saveLocalCache("matters", nextList);
    }
  };

  const deleteMatter = async (id: string) => {
    if (isCloudConnected) {
      await deleteDoc(doc(db, "cs_matters", id));
    } else {
      const nextList = matters.filter(m => m.id !== id);
      setMatters(nextList);
      saveLocalCache("matters", nextList);
    }
  };

  const saveTask = async (task: Task) => {
    const updated = { ...task, updatedAt: new Date().toISOString() };
    const existingTask = tasks.find(t => t.id === task.id);
    const client = clients.find(c => c.id === task.clientId);
    const clientName = client ? client.companyName : "Unassigned";

    if (isCloudConnected) {
      await setDoc(doc(db, "cs_tasks", task.id), updated);
    } else {
      const nextList = tasks.some(t => t.id === task.id)
        ? tasks.map(t => t.id === task.id ? updated : t)
        : [...tasks, updated];
      setTasks(nextList);
      saveLocalCache("tasks", nextList);
    }

    if (!existingTask) {
      await logActivity(
        "Task Created",
        `Created new task: "${task.taskName}" under category "${task.category || task.taskType}"`,
        task.id,
        clientName
      );
    } else if (task.deleted === true && existingTask.deleted !== true) {
      await logActivity(
        "Deleted",
        `Deleted task: "${task.taskName}" (soft delete)`,
        task.id,
        clientName
      );
    } else if (task.deleted !== true && existingTask.deleted === true) {
      await logActivity(
        "Status Shifted",
        `Restored task: "${task.taskName}" to active rotation`,
        task.id,
        clientName
      );
    } else if (existingTask.taskStatus !== task.taskStatus) {
      await logActivity(
        "Status Shifted",
        `Shifted status of "${task.taskName}" from "${existingTask.taskStatus}" to "${task.taskStatus}"`,
        task.id,
        clientName
      );
    } else {
      await logActivity(
        "Task Modified",
        `Updated task details for "${task.taskName}"`,
        task.id,
        clientName
      );
    }
  };

  const deleteTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    const taskName = task ? task.taskName : "Unknown Task";
    const client = task ? clients.find(c => c.id === task.clientId) : null;
    const clientName = client ? client.companyName : "Unassigned";

    // Optimistically update local state immediately using a functional updater
    // to prevent stale closure bugs when deleting multiple tasks in a single cycle.
    setTasks((prev) => {
      const nextList = prev.filter(t => t.id !== id);
      saveLocalCache("tasks", nextList);
      return nextList;
    });

    if (isCloudConnected) {
      try {
        await deleteDoc(doc(db, "cs_tasks", id));
      } catch (err) {
        console.error("Failed to delete task from Firestore:", err);
      }
    }

    try {
      await logActivity("Deleted", `Deleted task: "${taskName}"`, id, clientName);
    } catch (err) {
      console.error("Failed to log activity for task deletion:", err);
    }
  };

  const saveSubTask = async (sub: SubTask) => {
    const existingSub = subtasks.find(s => s.id === sub.id);
    const parentTask = tasks.find(t => t.id === sub.taskId);
    const taskName = parentTask ? parentTask.taskName : "Unknown Task";
    const client = parentTask ? clients.find(c => c.id === parentTask.clientId) : null;
    const clientName = client ? client.companyName : "Unassigned";

    if (isCloudConnected) {
      await setDoc(doc(db, "cs_subtasks", sub.id), sub);
    } else {
      const nextList = subtasks.some(s => s.id === sub.id)
        ? subtasks.map(s => s.id === sub.id ? sub : s)
        : [...subtasks, sub];
      setSubtasks(nextList);
      saveLocalCache("subtasks", nextList);
    }

    if (!existingSub) {
      await logActivity(
        "SubTask Added",
        `Added checklist item "${sub.subtaskName}" to task "${taskName}"`,
        sub.taskId,
        clientName
      );
    } else if (existingSub.isCompleted !== sub.isCompleted) {
      const statusText = sub.isCompleted ? "Completed" : "Pending";
      await logActivity(
        "SubTask Toggled",
        `Marked checklist item "${sub.subtaskName}" as ${statusText} in task "${taskName}"`,
        sub.taskId,
        clientName
      );
    }
  };

  const deleteSubTask = async (id: string) => {
    const sub = subtasks.find(s => s.id === id);
    const parentTask = sub ? tasks.find(t => t.id === sub.taskId) : null;
    const taskName = parentTask ? parentTask.taskName : "Unknown Task";
    const client = parentTask ? clients.find(c => c.id === parentTask.clientId) : null;
    const clientName = client ? client.companyName : "Unassigned";

    if (isCloudConnected) {
      await deleteDoc(doc(db, "cs_subtasks", id));
    } else {
      const nextList = subtasks.filter(s => s.id !== id);
      setSubtasks(nextList);
      saveLocalCache("subtasks", nextList);
    }

    if (sub) {
      await logActivity(
        "Deleted",
        `Removed checklist item "${sub.subtaskName}" from task "${taskName}"`,
        sub.taskId,
        clientName
      );
    }
  };

  const saveBilling = async (billing: Billing) => {
    const updated = { ...billing, updatedAt: new Date().toISOString() };
    const client = clients.find(c => c.id === billing.clientId);
    const clientName = client ? client.companyName : "Unassigned";

    if (isCloudConnected) {
      await setDoc(doc(db, "cs_billings", billing.id), updated);
    } else {
      const nextList = billings.some(b => b.id === billing.id)
        ? billings.map(b => b.id === billing.id ? updated : b)
        : [...billings, updated];
      setBillings(nextList);
      saveLocalCache("billings", nextList);
    }

    await logActivity(
      "Billing Logged",
      `Logged billing/invoice #${billing.invoiceNumber} for fee amount ₹${billing.totalInvoiceAmount} with status: ${billing.paymentStatus}`,
      undefined,
      clientName
    );
  };

  const deleteBilling = async (id: string) => {
    const billing = billings.find(b => b.id === id);
    const client = billing ? clients.find(c => c.id === billing.clientId) : null;
    const clientName = client ? client.companyName : "Unassigned";
    const invoiceNum = billing ? billing.invoiceNumber : "Unknown";

    if (isCloudConnected) {
      await deleteDoc(doc(db, "cs_billings", id));
    } else {
      const nextList = billings.filter(b => b.id !== id);
      setBillings(nextList);
      saveLocalCache("billings", nextList);
    }

    await logActivity(
      "Deleted",
      `Deleted billing/invoice #${invoiceNum}`,
      undefined,
      clientName
    );
  };

  const saveApprovalLog = async (log: ApprovalLog) => {
    if (isCloudConnected) {
      await setDoc(doc(db, "cs_approvalLogs", log.id), log);
    } else {
      const nextList = [...approvalLogs, log];
      setApprovalLogs(nextList);
      saveLocalCache("approvalLogs", nextList);
    }
  };

  const logActivity = async (
    actionType: string,
    description: string,
    taskId?: string,
    clientName?: string
  ) => {
    const logId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newLog: ActivityLog = {
      id: logId,
      taskId: taskId || "",
      clientName: clientName || "",
      userId: currentUser?.id || "anonymous",
      userName: currentUser?.fullName || "Anonymous User",
      actionType,
      description,
      timestamp: isCloudConnected ? serverTimestamp() : new Date().toISOString()
    };

    try {
      if (isCloudConnected) {
        await setDoc(doc(db, "cs_activity_log", logId), newLog);
      } else {
        const raw = localStorage.getItem("cos_activity_logs");
        const existingLocal = raw ? JSON.parse(raw) as ActivityLog[] : [];
        const updatedLocal = [newLog, ...existingLocal];
        saveLocalCache("activity_logs", updatedLocal);
      }
    } catch (err) {
      console.error("Failed to write activity log:", err);
    }
  };

  const fetchActivityLogs = async (
    limitAmount: number,
    lastVisibleDoc?: any,
    filters?: { taskId?: string; userId?: string; actionType?: string; startDate?: string; endDate?: string }
  ) => {
    if (!isCloudConnected) {
      const raw = localStorage.getItem("cos_activity_logs");
      const cachedLogs = raw ? JSON.parse(raw) as ActivityLog[] : [];
      let filtered = [...cachedLogs];
      if (filters) {
        if (filters.taskId) {
          filtered = filtered.filter(l => l.taskId === filters.taskId);
        }
        if (filters.userId) {
          filtered = filtered.filter(l => l.userId === filters.userId);
        }
        if (filters.actionType) {
          filtered = filtered.filter(l => l.actionType === filters.actionType);
        }
        if (filters.startDate) {
          const sDate = new Date(filters.startDate).getTime();
          filtered = filtered.filter(l => {
            const time = typeof l.timestamp === "string" ? new Date(l.timestamp).getTime() : Date.now();
            return time >= sDate;
          });
        }
        if (filters.endDate) {
          const eDate = new Date(filters.endDate).getTime() + 86400000;
          filtered = filtered.filter(l => {
            const time = typeof l.timestamp === "string" ? new Date(l.timestamp).getTime() : Date.now();
            return time <= eDate;
          });
        }
      }

      const startIndex = lastVisibleDoc ? (typeof lastVisibleDoc === "number" ? lastVisibleDoc : 0) : 0;
      const paginated = filtered.slice(startIndex, startIndex + limitAmount);
      const hasMore = startIndex + limitAmount < filtered.length;

      return {
        logs: paginated,
        lastVisible: startIndex + limitAmount,
        hasMore
      };
    }

    try {
      const collectionRef = collection(db, "cs_activity_log");
      const queryConstraints: any[] = [];

      queryConstraints.push(orderBy("timestamp", "desc"));

      if (filters?.taskId) {
        queryConstraints.push(where("taskId", "==", filters.taskId));
      }
      if (filters?.userId) {
        queryConstraints.push(where("userId", "==", filters.userId));
      }
      if (filters?.actionType) {
        queryConstraints.push(where("actionType", "==", filters.actionType));
      }

      if (lastVisibleDoc) {
        queryConstraints.push(startAfter(lastVisibleDoc));
      }

      queryConstraints.push(limit(limitAmount));

      const q = query(collectionRef, ...queryConstraints);
      const querySnapshot = await getDocs(q);

      const logs: ActivityLog[] = [];
      querySnapshot.forEach((d) => {
        const data = d.data();
        let timestampStr = "";
        if (data.timestamp && (data.timestamp as any).toDate) {
          timestampStr = (data.timestamp as any).toDate().toISOString();
        } else if (typeof data.timestamp === "string") {
          timestampStr = data.timestamp;
        } else {
          timestampStr = new Date().toISOString();
        }
        logs.push({
          ...(data as ActivityLog),
          id: d.id,
          timestamp: timestampStr
        });
      });

      let finalLogs = logs;
      if (filters?.startDate || filters?.endDate) {
        finalLogs = logs.filter(l => {
          const lTime = new Date(l.timestamp).getTime();
          if (filters.startDate) {
            const sTime = new Date(filters.startDate).getTime();
            if (lTime < sTime) return false;
          }
          if (filters.endDate) {
            const eTime = new Date(filters.endDate).getTime() + 86400000;
            if (lTime > eTime) return false;
          }
          return true;
        });
      }

      const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1] || null;
      const hasMore = querySnapshot.docs.length === limitAmount;

      return {
        logs: finalLogs,
        lastVisible,
        hasMore
      };
    } catch (err) {
      console.error("Error fetching activity logs:", err);
      return { logs: [], lastVisible: null, hasMore: false };
    }
  };

  const fetchCompletedTasks = async (
    limitAmount: number,
    lastVisibleDoc?: any,
    filters?: { clientId?: string; search?: string; month?: string; department?: string; category?: string }
  ) => {
    const runLocalQuery = () => {
      let filtered = tasks.filter(t => {
        if (t.deleted === true) return false;
        const isComp = t.isCompleted === true || t.reviewStatus === 'approved';
        return isComp;
      });

      if (filters?.search) {
        const term = filters.search.toLowerCase();
        filtered = filtered.filter(t => {
          const clientObj = clients.find(c => c.id === t.clientId);
          const cName = clientObj ? clientObj.companyName.toLowerCase() : "";
          const tName = t.taskName.toLowerCase();
          return cName.includes(term) || tName.includes(term);
        });
      }

      if (filters?.clientId) {
        filtered = filtered.filter(t => t.clientId === filters.clientId);
      }

      if (filters?.category) {
        filtered = filtered.filter(t => (t.category === filters.category || t.taskType === filters.category));
      }

      if (filters?.department) {
        filtered = filtered.filter(t => {
          const assignee = users.find(u => u.id === t.assignedToMakerId);
          return assignee?.department === filters.department;
        });
      }

      if (filters?.month) {
        filtered = filtered.filter(t => {
          if (!t.completionDate) return false;
          return t.completionDate.startsWith(filters.month!);
        });
      }

      filtered.sort((a, b) => {
        const dateA = a.completionDate || a.createdAt || "";
        const dateB = b.completionDate || b.createdAt || "";
        return dateB.localeCompare(dateA);
      });

      const startIndex = lastVisibleDoc ? (typeof lastVisibleDoc === "number" ? lastVisibleDoc : 0) : 0;
      const paginated = filtered.slice(startIndex, startIndex + limitAmount);
      const hasMore = startIndex + limitAmount < filtered.length;

      return {
        tasks: paginated,
        lastVisible: startIndex + limitAmount,
        hasMore
      };
    };

    if (!isCloudConnected) {
      return runLocalQuery();
    }

    try {
      const collectionRef = collection(db, "cs_tasks");
      const queryConstraints: any[] = [];

      queryConstraints.push(orderBy("completionDate", "desc"));

      if (lastVisibleDoc && typeof lastVisibleDoc !== "number") {
        queryConstraints.push(startAfter(lastVisibleDoc));
      }

      queryConstraints.push(limit(1000));

      const q = query(collectionRef, ...queryConstraints);
      const querySnapshot = await getDocs(q);

      const loadedTasks: Task[] = [];
      querySnapshot.forEach((d) => {
        const data = d.data() as Task;
        loadedTasks.push({
          ...data,
          id: d.id
        });
      });

      let filtered = loadedTasks.filter(t => {
        if (t.deleted === true) return false;
        const isComp = t.isCompleted === true || t.reviewStatus === 'approved';
        return isComp;
      });

      if (filters?.search) {
        const term = filters.search.toLowerCase();
        filtered = filtered.filter(t => {
          const clientObj = clients.find(c => c.id === t.clientId);
          const cName = clientObj ? clientObj.companyName.toLowerCase() : "";
          const tName = t.taskName.toLowerCase();
          return cName.includes(term) || tName.includes(term);
        });
      }

      if (filters?.clientId) {
        filtered = filtered.filter(t => t.clientId === filters.clientId);
      }

      if (filters?.category) {
        filtered = filtered.filter(t => (t.category === filters.category || t.taskType === filters.category));
      }

      if (filters?.department) {
        filtered = filtered.filter(t => {
          const assignee = users.find(u => u.id === t.assignedToMakerId);
          return assignee?.department === filters.department;
        });
      }

      if (filters?.month) {
        filtered = filtered.filter(t => {
          if (!t.completionDate) return false;
          return t.completionDate.startsWith(filters.month!);
        });
      }

      const paginated = filtered.slice(0, limitAmount);
      const hasMore = filtered.length > limitAmount;
      const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1] || null;

      return {
        tasks: paginated,
        lastVisible: hasMore ? lastVisible : null,
        hasMore
      };
    } catch (err) {
      console.warn("Firestore completed tasks query failed, falling back locally:", err);
      return runLocalQuery();
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        firebaseUser,
        signOutUser,
        users,
        clients,
        directors,
        shareholders,
        matters,
        tasks,
        subtasks,
        approvalLogs,
        billings,
        isCloudConnected,
        isLoading,
        activeView,
        setActiveView,
        selectedClientId,
        setSelectedClientId,
        selectedMatterId,
        setSelectedMatterId,
        switchUserRole,
        resetToSeeds,
        saveUser,
        saveClient,
        deleteClient,
        saveDirector,
        deleteDirector,
        saveShareholder,
        deleteShareholder,
        saveMatter,
        deleteMatter,
        saveTask,
        deleteTask,
        saveSubTask,
        deleteSubTask,
        saveBilling,
        deleteBilling,
        saveApprovalLog,
        logActivity,
        fetchActivityLogs,
        fetchCompletedTasks
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
