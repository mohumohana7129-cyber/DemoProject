import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type UserRole = 'admin' | 'organizer' | 'student' | 'reviewer';

export interface AppUser {
  email: string;
  role: UserRole;
  department?: string;
}

interface AdminAuthContextType {
  isAuthenticated: boolean;
  currentUser: AppUser | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  // Admin-only: manage organizer roles
  assignOrganizer: (email: string) => void;
  revokeOrganizer: (email: string) => void;
  getAllUsers: () => AppUser[];
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

const USERS_KEY = 'campus_users';
const SESSION_KEY = 'campus_session';

// Pre-authorized admin (immutable)
const ADMIN_EMAIL = 'admin@college.edu';

// Department list for student auto-assignment
export const DEPARTMENTS = [
  'Department of Psychology',
  'Department of Media Studies',
  'Department of English',
  'Department of Social Sciences and Languages',
  'Department of Social Work',
  'Department of Management',
  'Department of Professional Management Studies',
  'Department of Commerce',
  'Department of Professional Accounting & Finance',
  'Department of Economics',
  'Department of Computer Science (UG)',
  'Department of Computer Science (PG)',
  'Department of Physical Sciences',
  'Department of Life Sciences',
  'Department of Forensic Science',
  'Department of Law (School of Law)',
];

const getDefaultDepartment = (email: string): string => {
  // Simple hash-based department assignment for demo
  let hash = 0;
  for (let i = 0; i < email.length; i++) {
    hash = ((hash << 5) - hash) + email.charCodeAt(i);
    hash |= 0;
  }
  return DEPARTMENTS[Math.abs(hash) % DEPARTMENTS.length];
};

const getStoredUsers = (): AppUser[] => {
  try {
    const stored = localStorage.getItem(USERS_KEY);
    let users: AppUser[] = stored ? JSON.parse(stored) : [];
    
    let changed = false;
    
    // Admin
    const adminIdx = users.findIndex(u => u.email === ADMIN_EMAIL);
    if (adminIdx >= 0) {
      if (users[adminIdx].role !== 'admin') {
        users[adminIdx].role = 'admin';
        changed = true;
      }
    } else {
      users.push({ email: ADMIN_EMAIL, role: 'admin' });
      changed = true;
    }

    // Reviewer
    const reviewerIdx = users.findIndex(u => u.email === 'reviewer@campusconnect.com');
    if (reviewerIdx >= 0) {
      if (users[reviewerIdx].role !== 'reviewer') {
        users[reviewerIdx].role = 'reviewer';
        changed = true;
      }
    } else {
      users.push({ email: 'reviewer@campusconnect.com', role: 'reviewer' });
      changed = true;
    }

    // Organizer
    const organizerIdx = users.findIndex(u => u.email === 'organizer@college.edu');
    if (organizerIdx >= 0) {
      if (users[organizerIdx].role !== 'organizer') {
        users[organizerIdx].role = 'organizer';
        changed = true;
      }
    } else {
      users.push({ email: 'organizer@college.edu', role: 'organizer' });
      changed = true;
    }

    if (changed || !stored) {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    return users;
  } catch {
    const defaults: AppUser[] = [
      { email: ADMIN_EMAIL, role: 'admin' },
      { email: 'organizer@college.edu', role: 'organizer' },
      { email: 'student@college.edu', role: 'student', department: 'Department of Computer Science (UG)' },
      { email: 'reviewer@campusconnect.com', role: 'reviewer' }
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(defaults));
    return defaults;
  }
};

const setStoredUsers = (users: AppUser[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const AdminAuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Restore session
    try {
      const session = localStorage.getItem(SESSION_KEY);
      if (session) {
        const user: AppUser = JSON.parse(session);
        // Verify user still exists in the user list with correct role
        const users = getStoredUsers();
        const found = users.find(u => u.email === user.email);
        if (found) {
          setCurrentUser(found);
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem(SESSION_KEY);
          localStorage.removeItem('loggedInUserEmail');
          localStorage.removeItem('loggedInUserRole');
          localStorage.removeItem('loggedInUserName');
        }
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('loggedInUserEmail');
      localStorage.removeItem('loggedInUserRole');
      localStorage.removeItem('loggedInUserName');
    }
  }, []);

  const login = async (email: string, _password: string): Promise<{ success: boolean; message: string }> => {
    if (!email || !email.includes('@')) {
      return { success: false, message: 'Please enter a valid email address' };
    }

    const normalizedEmail = email.toLowerCase().trim();
    const users = getStoredUsers();

    // Find existing user or create as student
    let user = users.find(u => u.email === normalizedEmail);

    if (!user) {
      // New email → default Student role
      user = {
        email: normalizedEmail,
        role: 'student',
      };
      users.push(user);
      setStoredUsers(users);
    }

    setCurrentUser(user);
    setIsAuthenticated(true);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));

    return { success: true, message: `Welcome! Logged in as ${user.role}` };
  };

  const logout = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem('loggedInUserEmail');
    localStorage.removeItem('loggedInUserRole');
    localStorage.removeItem('loggedInUserName');
  };

  const assignOrganizer = (email: string) => {
    if (currentUser?.role !== 'admin') return;
    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail === ADMIN_EMAIL) return; // Can't change admin

    const users = getStoredUsers();
    const idx = users.findIndex(u => u.email === normalizedEmail);
    if (idx >= 0) {
      users[idx].role = 'organizer';
      delete users[idx].department; // Organizers don't need department
    } else {
      users.push({ email: normalizedEmail, role: 'organizer' });
    }
    setStoredUsers(users);
  };

  const revokeOrganizer = (email: string) => {
    if (currentUser?.role !== 'admin') return;
    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail === ADMIN_EMAIL) return;

    const users = getStoredUsers();
    const idx = users.findIndex(u => u.email === normalizedEmail);
    if (idx >= 0) {
      users[idx].role = 'student';
      users[idx].department = getDefaultDepartment(normalizedEmail);
      setStoredUsers(users);
    }
  };

  const getAllUsers = (): AppUser[] => {
    return getStoredUsers();
  };

  return (
    <AdminAuthContext.Provider value={{
      isAuthenticated,
      currentUser,
      login,
      logout,
      assignOrganizer,
      revokeOrganizer,
      getAllUsers,
    }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return context;
};
