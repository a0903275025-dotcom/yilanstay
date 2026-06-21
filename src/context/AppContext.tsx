import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  onAuthStateChanged,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  query,
  orderBy,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  BAndB,
  UserProfile,
  PlatformSettings,
  Category,
  Vendor,
  UserRole,
} from "../types";

declare global {
  interface Window {
    dataLayer: any[];
  }
}

interface AppContextType {
  user: FirebaseUser | null;
  userProfile: UserProfile | null;
  bandbs: BAndB[];
  categories: Category[];
  vendors: Vendor[];
  platformSettings: PlatformSettings;
  isAuthReady: boolean;
  handleLogin: () => Promise<void>;
  handleEmailLogin: (email: string, password: string) => Promise<void>;
  handleLogout: () => Promise<void>;
  updateVendor: (id: number, data: Partial<Vendor>) => Promise<void>;
  updateRoomWeight: (
    bbId: string,
    roomType: string,
    weight: number,
  ) => Promise<void>;
  getSortedRooms: (filters: { pax: number }, isSuspect?: boolean) => any[];
  trackEvent: (eventName: string, data: any) => void;
  updatePlatformSettings: (updates: Partial<PlatformSettings>) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [bandbs, setBandbs] = useState<BAndB[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    announcement: "",
    topAnnouncement: "",
    contactEmail: "",
    platformInfo: "",
  });

  const trackEvent = (eventName: string, data: any) => {
    if (window.dataLayer) {
      // 命脈確認：,ID, 格式 (最高指令)
      const trackedId = user ? `,${user.uid},` : ",guest,";
      const formattedData = { ...data };

      if (formattedData.id) formattedData.id = `,${formattedData.id},`;
      if (formattedData.uid) formattedData.uid = `,${formattedData.uid},`;

      window.dataLayer.push({
        event: eventName,
        trackedId: trackedId,
        timestamp: new Date().toISOString(),
        ...formattedData,
      });
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const lowerEmail = u.email?.toLowerCase() || "";
        const userDoc = await getDoc(doc(db, "users", u.uid));
        let profile: UserProfile;

        if (!userDoc.exists()) {
          const isMainAdmin =
            lowerEmail === "a0903275025@gmail.com" ||
            lowerEmail === "a0803275025@gmail.com";
          profile = {
            uid: `,${u.uid},`,
            email: u.email || "",
            role: isMainAdmin ? UserRole.SUPER_BOSS : UserRole.OPERATOR,
            isAdmin: isMainAdmin,
            claimedBAndBIds: [],
          };
          await setDoc(doc(db, "users", u.uid), profile);
        } else {
          profile = userDoc.data() as UserProfile;
          // 統帥指令：強制補上 SUPER_BOSS 權限
          const isMainAdmin =
            lowerEmail === "a0903275025@gmail.com" ||
            lowerEmail === "a0803275025@gmail.com";
          if (isMainAdmin) profile.role = UserRole.SUPER_BOSS;

          if (!profile.uid.startsWith(",")) {
            profile.uid = `,${u.uid},`;
            await updateDoc(doc(db, "users", u.uid), {
              uid: profile.uid,
              role: profile.role,
            });
          }
        }

        // 額外救援邏輯：URL 參數直通門
        const params = new URLSearchParams(window.location.search);
        if (params.get("boss") === "true") {
          profile.role = UserRole.SUPER_BOSS;
        }

        // 【已修正】移除強制跳轉，以免老闆無法檢視前台首頁
        // 統帥指令：偵測到志鴻兄 (Super Boss)，標記身分但不強制跳轉
        const isBoss =
          lowerEmail === "a0903275025@gmail.com" ||
          lowerEmail === "a0803275025@gmail.com";
        /*
        if (isBoss && !window.location.pathname.includes('super_admin_panel')) {
           console.log("偵測到志鴻兄，正在導向總指揮部 (Power Center)...");
           window.location.href = "/super_admin_panel";
           return; 
        }
        */

        setUserProfile(profile);
      } else {
        setUserProfile(null);
      }
      setIsAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = collection(db, "bandbs");

    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }) as BAndB)
          .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

        setBandbs(items);
      },
      (error) => {
        console.error("bandbs snapshot error:", error);
        setBandbs([]);
      },
    );
  }, []);

  useEffect(() => {
    const q = query(collection(db, "categories"), orderBy("order", "asc"));
    return onSnapshot(q, (snapshot) => {
      setCategories(
        snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Category),
      );
    });
  }, []);

  useEffect(() => {
    const q = query(collection(db, "vendors"), orderBy("id", "asc"));
    return onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        // 初始化 12 個席位
        const initialVendors: Vendor[] = Array.from({ length: 12 }, (_, i) => ({
          id: i + 1,
          name: `YilanStay 旗艦席位 ${i + 1}`,
          isActive: false,
          region: "宜蘭全境",
          description:
            "此席位虛位以待，專為宜蘭頂級合法民宿保留。點擊聯繫總部申請入駐。",
        }));
        for (const v of initialVendors) {
          await setDoc(doc(db, "vendors", String(v.id)), v);
        }
      } else {
        setVendors(snapshot.docs.map((doc) => doc.data() as Vendor));
      }
    });
  }, []);

  useEffect(() => {
    return onSnapshot(doc(db, "settings", "platform"), (docSnap) => {
      if (docSnap.exists()) {
        setPlatformSettings(docSnap.data() as PlatformSettings);
      }
    });
  }, []);

  const updatePlatformSettings = async (updates: Partial<PlatformSettings>) => {
    try {
      await updateDoc(doc(db, "settings", "platform"), updates);
    } catch (e) {
      console.error("Update platform settings failed", e);
    }
  };

  const updateVendor = async (id: number, data: Partial<Vendor>) => {
    try {
      await updateDoc(doc(db, "vendors", String(id)), data);
    } catch (e) {
      console.error("Update vendor failed", e);
    }
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      const msg =
        error.code === "auth/invalid-credential"
          ? "信箱或密碼錯誤，請再試一次。"
          : `登入失敗: ${error.message}`;
      throw new Error(msg);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const updateRoomWeight = async (
    bbId: string,
    roomType: string,
    weight: number,
  ) => {
    const bb = bandbs.find((b) => b.id === bbId);
    if (!bb || !bb.roomDetails) return;

    const updatedRooms = bb.roomDetails.map((r) =>
      r.type === roomType
        ? { ...r, admin_weight: weight, is_vip_list: weight > 0 }
        : r,
    );

    await updateDoc(doc(db, "bandbs", bbId), { roomDetails: updatedRooms });
  };

  const getSortedRooms = (
    filters: { pax: number },
    isSuspect: boolean = false,
  ) => {
    // 階段一：硬性過濾 (需求第一)
    let filtered = bandbs
      .flatMap((bb) =>
        (bb.roomDetails || []).map((r) => ({
          ...r,
          bbName: bb.name,
          bbId: bb.id,
          isLegal: bb.isLegal,
        })),
      )
      .filter((r) => r.maxPeople >= filters.pax && r.isLegal);

    // 階段二：隱形權重排序 (權重開路)
    const sorted = filtered.sort((a, b) => {
      const scoreA =
        (a.admin_weight || 0) * 10000 + (a.price > 0 ? 1000 / a.price : 0);
      const scoreB =
        (b.admin_weight || 0) * 10000 + (b.price > 0 ? 1000 / b.price : 0);
      return scoreB - scoreA;
    });

    // 安全防禦：隨機擾動 (Cloaking)
    if (isSuspect) {
      return sorted.slice().sort(() => Math.random() - 0.5);
    }

    // Data Stripping: 脫敏處理，嚴禁傳回 admin_weight
    return sorted.map(({ admin_weight, ...rest }) => rest);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        userProfile,
        bandbs,
        categories,
        vendors,
        platformSettings,
        isAuthReady,
        handleLogin,
        handleEmailLogin,
        handleLogout,
        updateVendor,
        updateRoomWeight,
        getSortedRooms,
        trackEvent,
        updatePlatformSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context)
    throw new Error("useAppContext must be used within AppProvider");
  return context;
};

