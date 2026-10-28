
export type AccountProfile = {
  name: string;
  email: string;
  phone: string;
};

export type Address = {
  id: string;
  label: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

function getStorageKey(key: string) {
  const user = localStorage.getItem("go-green-current-user");

  if (!user) return null;

  try {
    const parsed = JSON.parse(user);
    if (!parsed?.id) return null;
    return `go-green-${key}-${parsed.id}`;
  } catch {
    return null;
  }
}

export function getProfile(): AccountProfile | null {
  if (typeof window === "undefined") return null;

  const key = getStorageKey("profile");
  if (!key) return null;

  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved) as AccountProfile;

    const user = JSON.parse(
      localStorage.getItem("go-green-current-user") || "{}"
    );

    return {
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
    };
  } catch {
    return null;
  }
}

export function saveProfile(profile: AccountProfile) {
  const key = getStorageKey("profile");
  if (!key) return false;

  localStorage.setItem(key, JSON.stringify(profile));
  return true;
}

export function getAddresses(): Address[] {
  if (typeof window === "undefined") return [];

  const key = getStorageKey("addresses");
  if (!key) return [];

  try {
    return JSON.parse(localStorage.getItem(key) || "[]") as Address[];
  } catch {
    return [];
  }
}

export function saveAddresses(addresses: Address[]) {
  const key = getStorageKey("addresses");
  if (!key) return false;

  localStorage.setItem(key, JSON.stringify(addresses));
  return true;
}
