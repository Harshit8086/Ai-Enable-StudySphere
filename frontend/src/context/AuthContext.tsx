import { createContext, useContext, useState, ReactNode } from "react";
import { authApi, LoginRequest, RegisterRequest, User } from "@/lib/api/auth";
import { useNavigate } from "react-router-dom";

interface AuthContextType {
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  user: User | null;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  login: async () => {},
  signup: async () => {},
  logout: () => {},
  user: null,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!localStorage.getItem("studysphere_token")
  );
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem("studysphere_user");
    return stored ? JSON.parse(stored) : null;
  });

  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password } as LoginRequest);
      const { token, user: userData } = response.data;
      localStorage.setItem("studysphere_token", token);
      localStorage.setItem("studysphere_user", JSON.stringify(userData));
      setIsAuthenticated(true);
      setUser(userData);
      navigate("/dashboard");
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    try {
      const response = await authApi.register({ name, email, password } as RegisterRequest);
      const { token, user: userData } = response.data;
      localStorage.setItem("studysphere_token", token);
      localStorage.setItem("studysphere_user", JSON.stringify(userData));
      setIsAuthenticated(true);
      setUser(userData);
      navigate("/dashboard");
    } catch (error) {
      console.error("Signup failed:", error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem("studysphere_token");
    localStorage.removeItem("studysphere_user");
    setIsAuthenticated(false);
    setUser(null);
    navigate("/login");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, signup, logout, user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
