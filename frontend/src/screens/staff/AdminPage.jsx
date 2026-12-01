"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BedDouble,
  RefreshCw,
  LogOut,
  Users,
  Inbox,
  Plus,
  Save,
  Ban,
  Trash2,
  Search,
  X,
  Menu,
  ChevronLeft,
  ChevronRight,
  TicketPercent,
  UserCog,
  KeyRound,
  CalendarRange,
  TrendingUp,
} from "lucide-react";
import { apiFetch } from "@/services/api";
import { useAuth } from "@/contexts/AuthProvider";
import EnquiryInbox from "@/components/staff/EnquiryInbox";
import PromoCodes from "@/components/staff/PromoCodes";
import AvailabilityMatrix from "@/components/staff/AvailabilityMatrix";
import SalesAnalytics from "@/components/staff/SalesAnalytics";
import { useSiteConfig } from "@/contexts/SiteConfigProvider";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "sales", label: "Sales", icon: TrendingUp },
  { id: "matrix", label: "Availability Calender", icon: CalendarRange },
  { id: "inventory", label: "Room inventory", icon: BedDouble },
  { id: "enquiries", label: "Enquiries", icon: Inbox },
  { id: "promos", label: "Promo codes", icon: TicketPercent },
  { id: "staff", label: "Staff", icon: UserCog },
];

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

function getBookingPages(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set([1, total, current - 1, current, current + 1]);

  if (current <= 3) {
    [2, 3, 4].forEach((page) => pages.add(page));
  }

  if (current >= total - 2) {
    [total - 3, total - 2, total - 1].forEach((page) =>
      pages.add(page)
    );
  }

  const sortedPages = [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const result = [];

  sortedPages.forEach((page, index) => {
    if (index > 0 && page - sortedPages[index - 1] > 1) {
      result.push("...");
    }

    result.push(page);
  });

  return result;
}

function StatCard({ title, value, detail, icon: Icon }) {
  return (
    <div className="border border-border bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-stone-500">{title}</span>
        <Icon size={18} className="text-wood" />
      </div>

      <p className="mt-4 font-display text-3xl text-forest">
        {value}
      </p>

      <p className="mt-1 text-[11px] text-stone-400">
        {detail}
      </p>
    </div>
  );
}

function GlobalRefreshButton({ onClick, refreshing }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      title="Refresh"
      aria-label="Refresh workspace"
      className="grid size-10 shrink-0 place-items-center rounded-full bg-coffee text-white transition hover:bg-wood disabled:opacity-50"
    >
      <RefreshCw
        size={16}
        className={refreshing ? "animate-spin" : ""}
      />
    </button>
  );
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const { resortName, updateResortName } = useSiteConfig();
  const [brandName, setBrandName] = useState(resortName);
  const [savingBrand, setSavingBrand] = useState(false);
  const [brandMessage, setBrandMessage] = useState({ type: "", text: "" });

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [editingRoomId, setEditingRoomId] = useState(null);
  const [editingRoomNumber, setEditingRoomNumber] = useState("");
  const [savingRoomNumberId, setSavingRoomNumberId] = useState(null);

  function startEditingRoomNumber(room) {
    if (room.isRetired) return;
    setRoomInventoryMessage({ type: "", text: "" });
    setEditingRoomId(room.id);
    setEditingRoomNumber(room.roomNumber);
  }

  async function saveRoomNumber(room) {
    if (editingRoomId !== room.id) return;

    const nextNumber = editingRoomNumber.trim().toUpperCase();
    setEditingRoomId(null);

    if (!nextNumber || nextNumber === room.roomNumber) return;

    setSavingRoomNumberId(room.id);
    setRoomInventoryMessage({ type: "", text: "" });

    try {
      await apiFetch(`/rooms/${room.id}`, {
        method: "PATCH",
        body: JSON.stringify({ roomNumber: nextNumber }),
      });

      await loadInventory();
      setRoomInventoryMessage({
        type: "success",
        text: `Renamed ${room.roomNumber} to ${nextNumber}.`,
      });
    } catch (err) {
      setRoomInventoryMessage({
        type: "error",
        text: err.message || "Failed to update room number.",
      });
    } finally {
      setSavingRoomNumberId(null);
    }
  }

  useEffect(() => {
    setBrandName(resortName);
  }, [resortName]);

  // Lock background scroll and allow Escape when mobile drawer is open.
  useEffect(() => {
    if (!mobileDrawerOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    function onKeyDown(e) {
      if (e.key === "Escape") {
        setMobileDrawerOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileDrawerOpen]);

  async function saveResortName(event) {
    event.preventDefault();
    const trimmed = brandName.trim();
    if (!trimmed) return;

    setSavingBrand(true);
    setBrandMessage({ type: "", text: "" });

    try {
      await updateResortName(trimmed);
      setBrandMessage({
        type: "success",
        text: `Resort name updated to "${trimmed}".`,
      });
    } catch (err) {
      setBrandMessage({
        type: "error",
        text: err.message || "Failed to update resort name.",
      });
    } finally {
      setSavingBrand(false);
    }
  }

  const [activeSection, setActiveSection] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryEdits, setCategoryEdits] = useState({});
  const [savingCategoryId, setSavingCategoryId] = useState(null);

  const [roomCount, setRoomCount] = useState("1");
  const [roomTypeId, setRoomTypeId] = useState("");
  const [savingRoom, setSavingRoom] = useState(false);
  const [guestValues] = useState({});
  const [physicalValues] = useState({});

  const [roomTypeValues] = useState({});
  const [newRoomType, setNewRoomType] = useState({
    name: "",
    roomPrefix: "",
    startingNumber: "101",
    maxGuests: "2",
    area: "",
    amenities: "",
  });
  const [savingRoomType, setSavingRoomType] = useState(false);

  const [deleteRoomTypeId, setDeleteRoomTypeId] = useState("");
  const [deleteRoomCount, setDeleteRoomCount] = useState("1");
  const [deletingRooms, setDeletingRooms] = useState(false);
  const [roomInventoryMessage, setRoomInventoryMessage] = useState({
    type: "",
    text: "",
  });

  const [staffList, setStaffList] = useState([]);
  const [staffEdits, setStaffEdits] = useState({});
  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    phone: "",
    role: "RESERVATIONS",
    password: "",
  });
  const [savingStaff, setSavingStaff] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [staffMessage, setStaffMessage] = useState({ type: "", text: "" });

  const loadStaff = useCallback(async () => {
    const data = await apiFetch("/staff");
    const list = data.staff || [];
    setStaffList(list);
    setStaffEdits(
      Object.fromEntries(
        list.map((m) => [
          m.id,
          { name: m.name, email: m.email, phone: m.phone || "", role: m.role },
        ])
      )
    );
  }, []);

  // Booking search and pagination
  const [bookings, setBookings] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [bookingError, setBookingError] = useState("");
  const [bookingSearchInput, setBookingSearchInput] = useState("");
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingSearchOpen, setBookingSearchOpen] = useState(false);
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingPagination, setBookingPagination] = useState({
    total: 0,
    totalPages: 0,
  });
  const [bookingRefreshKey, setBookingRefreshKey] = useState(0);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login");
    } else if (user.role !== "ADMIN") {
      router.replace("/staff/dashboard");
    }
  }, [user, authLoading, router]);

  const loadDashboard = useCallback(async () => {
    const data = await apiFetch("/analytics/admin");
    setDashboard(data.overview);
  }, []);

  const loadInventory = useCallback(async () => {
    const [typesData, roomsData, ratesData] = await Promise.all([
      apiFetch("/room-types"),
      apiFetch("/rooms"),
      apiFetch("/rates"),
    ]);

    const types = typesData.roomTypes || [];
    const physicalRooms = roomsData.rooms || [];
    const rates = ratesData.rates || [];

    const latestPriceByType = {};
    for (const rate of rates) {
      if (rate.roomTypeId) {
        latestPriceByType[rate.roomTypeId] = String(Number(rate.price));
      }
    }

    setRoomTypes(types);
    setRooms(physicalRooms);

    setCategoryEdits(
      Object.fromEntries(
        types.map((type) => [
          type.id,
          {
            area: type.area == null ? "" : String(type.area),
            amenities: (type.amenities || []).join(", "),
            roomPrefix: type.roomPrefix || "",
            startingNumber: String(type.startingNumber ?? 101),
            price: latestPriceByType[type.id] ?? "",
            maxGuests: String(type.maxGuests),
          },
        ])
      )
    );
  }, []);

  // Fetch bookings from the backend, 10 at a time.
  const loadBookings = useCallback(async () => {
    setBookingLoading(true);
    setBookingError("");

    try {
      const params = new URLSearchParams({
        page: String(bookingPage),
        limit: "10",
      });

      if (bookingSearch) {
        params.set("search", bookingSearch);
      }

      const data = await apiFetch(`/bookings?${params}`);

      setBookings(data.bookings || []);
      setBookingPagination(
        data.pagination || {
          total: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  }, [bookingPage, bookingSearch]);

  async function saveCategoryRow(id) {
    const draft = categoryEdits[id];
    if (!draft) return;

    const roomPrefix = draft.roomPrefix.trim().toUpperCase();
    const startingNumber = Number(draft.startingNumber);
    const maxGuests = Number(draft.maxGuests);
    const area = draft.area.trim() ? Number(draft.area) : null;
    const amenities = draft.amenities
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const price = draft.price.trim() ? Number(draft.price) : null;

    if (!/^[A-Z0-9]{1,6}$/.test(roomPrefix)) {
      console.error("Prefix must contain 1–6 letters or numbers.");
      return;
    }

    if (
      !Number.isInteger(startingNumber) ||
      startingNumber < 1 ||
      startingNumber > 999999
    ) {
      console.error("Starting number must be between 1 and 999999.");
      return;
    }

    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 50) {
      console.error("Maximum guests must be between 1 and 50.");
      return;
    }

    if (area !== null && (!Number.isInteger(area) || area < 1)) {
      console.error("Room area must be a positive whole number.");
      return;
    }

    if (
      amenities.length > 30 ||
      amenities.some((item) => item.length > 60)
    ) {
      console.error("Maximum 30 amenities, each up to 60 characters.");
      return;
    }

    if (price !== null && (!Number.isFinite(price) || price <= 0)) {
      console.error("Price must be a positive number.");
      return;
    }

    setSavingCategoryId(id);

    try {
      await apiFetch(`/room-types/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          roomPrefix,
          startingNumber,
          maxGuests,
          area,
          amenities,
        }),
      });

      if (price !== null) {
        const effectiveDate = new Date().toISOString().slice(0, 10);
        await apiFetch("/rates", {
          method: "POST",
          body: JSON.stringify({
            roomTypeId: id,
            price,
            gstRate: 18,
            effectiveDate,
          }),
        });
      }

      await loadInventory();
    } catch (err) {
      console.error("Failed to save room category:", err);
    } finally {
      setSavingCategoryId(null);
    }
  }

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      loadBookings();
    }
  }, [authLoading, user, loadBookings, bookingRefreshKey]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadDashboard(),
        loadInventory(),
        loadStaff(),
      ]);
      setBookingRefreshKey((current) => current + 1);
    } catch (err) {
      console.error("Failed to refresh admin dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, [loadDashboard, loadInventory, loadStaff]);

  async function createStaffMember(event) {
    event.preventDefault();
    setSavingStaff(true);
    setStaffMessage({ type: "", text: "" });
    try {
      await apiFetch("/staff", {
        method: "POST",
        body: JSON.stringify({
          ...newStaff,
          phone: newStaff.phone.trim() || null,
        }),
      });
      setNewStaff({
        name: "",
        email: "",
        phone: "",
        role: "RESERVATIONS",
        password: "",
      });
      setStaffMessage({ type: "success", text: "Staff account created." });
      await loadStaff();
    } catch (err) {
      setStaffMessage({ type: "error", text: err.message });
    } finally {
      setSavingStaff(false);
    }
  }

  async function saveStaffMember(id) {
    const draft = staffEdits[id];
    if (!draft) return;
    setStaffMessage({ type: "", text: "" });

    try {
      await apiFetch(`/staff/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: draft.name,
          email: draft.email,
          phone: draft.phone.trim() || null,
          role: draft.role,
        }),
      });
      setStaffMessage({ type: "success", text: "Staff details updated." });
      await loadStaff();
    } catch (err) {
      setStaffMessage({ type: "error", text: err.message });
    }
  }

  async function toggleStaffActive(member) {
    setStaffMessage({ type: "", text: "" });
    try {
      await apiFetch(`/staff/${member.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !member.isActive }),
      });
      await loadStaff();
    } catch (err) {
      setStaffMessage({ type: "error", text: err.message });
    }
  }

  async function handleAdminPasswordReset(event) {
    event.preventDefault();
    if (!resetTarget) return;
    setStaffMessage({ type: "", text: "" });

    try {
      await apiFetch(`/staff/${resetTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({ password: resetPasswordValue }),
      });
      setStaffMessage({
        type: "success",
        text: `Password updated for ${resetTarget.name}.`,
      });
      setResetTarget(null);
      setResetPasswordValue("");
    } catch (err) {
      setStaffMessage({ type: "error", text: err.message });
    }
  }

  async function deleteStaffMember(member) {
    const confirmed = window.confirm(
      `Permanently delete staff account "${member.name}" (${member.email})?`
    );
    if (!confirmed) return;

    setStaffMessage({ type: "", text: "" });
    try {
      await apiFetch(`/staff/${member.id}`, { method: "DELETE" });
      setStaffMessage({ type: "success", text: "Staff account deleted." });
      await loadStaff();
    } catch (err) {
      setStaffMessage({ type: "error", text: err.message });
    }
  }

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      refresh();
    }
  }, [authLoading, user, refresh]);

  async function saveMaxGuests(id) {
    const maxGuests = Number(guestValues[id]);

    if (
      !Number.isInteger(maxGuests) ||
      maxGuests < 1 ||
      maxGuests > 50
    ) {
      console.error("Maximum guests must be between 1 and 50.");
      return;
    }

    try {
      await apiFetch(`/room-types/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ maxGuests }),
      });

      await loadInventory();
    } catch (err) {
      console.error("Failed to update maximum guests:", err);
    }
  }

  async function saveRoomTypeSettings(id) {
    const values = roomTypeValues[id];

    if (!values) return;

    const startingNumber = Number(values.startingNumber);
    const roomPrefix = values.roomPrefix.trim().toUpperCase();
    const area = values.area.trim() ? Number(values.area) : null;

    const amenities = values.amenities
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (!/^[A-Z0-9]{1,6}$/.test(roomPrefix)) {
      console.error("Prefix must contain 1–6 letters or numbers.");
      return;
    }

    if (
      !Number.isInteger(startingNumber) ||
      startingNumber < 1 ||
      startingNumber > 999999
    ) {
      console.error("Starting number must be between 1 and 999999.");
      return;
    }

    if (
      area !== null &&
      (!Number.isInteger(area) || area < 1)
    ) {
      console.error("Room area must be a positive whole number.");
      return;
    }

    if (
      amenities.length > 30 ||
      amenities.some((item) => item.length > 60)
    ) {
      console.error("Maximum 30 amenities, each up to 60 characters.");
      return;
    }

    try {
      await apiFetch(`/room-types/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          roomPrefix,
          startingNumber,
          area,
          amenities,
        }),
      });

      await loadInventory();
    } catch (err) {
      console.error("Failed to update room category:", err);
    }
  }

  async function deleteRoomType(id, name) {
    const confirmed = window.confirm(
      `Permanently delete "${name}" and ALL its physical rooms?\n\n` +
      "This action cannot be undone. Categories with active or historical booking records cannot be deleted."
    );

    if (!confirmed) return;

    try {
      await apiFetch(`/room-types/${id}`, {
        method: "DELETE",
      });

      await loadInventory();
    } catch (error) {
      console.error("Failed to delete room category:", error);
      window.alert(
        error.message || "Unable to delete room category."
      );
    }
  }

  async function createRoomType(event) {
    event.preventDefault();

    const area = newRoomType.area.trim()
      ? Number(newRoomType.area)
      : null;

    const amenities = newRoomType.amenities
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      ...newRoomType,
      roomPrefix: newRoomType.roomPrefix.trim().toUpperCase(),
      startingNumber: Number(newRoomType.startingNumber),
      maxGuests: Number(newRoomType.maxGuests),
      area,
      amenities,
    };

    if (!/^[A-Z0-9]{1,6}$/.test(payload.roomPrefix)) {
      console.error("Prefix must contain 1–6 letters or numbers.");
      return;
    }

    if (
      area !== null &&
      (!Number.isInteger(area) || area < 1)
    ) {
      console.error("Room area must be a positive whole number.");
      return;
    }

    if (
      amenities.length > 30 ||
      amenities.some((item) => item.length > 60)
    ) {
      console.error("Maximum 30 amenities, each up to 60 characters.");
      return;
    }

    setSavingRoomType(true);

    try {
      await apiFetch("/room-types", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setNewRoomType({
        name: "",
        roomPrefix: "",
        startingNumber: "101",
        maxGuests: "2",
        area: "",
        amenities: "",
      });

      await loadInventory();
    } catch (err) {
      console.error("Failed to create room category:", err);
    } finally {
      setSavingRoomType(false);
    }
  }

  async function savePhysicalUnits(id) {
    const totalUnits = Number(physicalValues[id]);

    if (
      !Number.isInteger(totalUnits) ||
      totalUnits < 0 ||
      totalUnits > 500
    ) {
      console.error("Physical units must be between 0 and 500.");
      return;
    }

    try {
      await apiFetch(`/rooms/category/${id}/units`, {
        method: "PATCH",
        body: JSON.stringify({ totalUnits }),
      });

      await loadInventory();
    } catch (err) {
      console.error("Failed to update physical units:", err);
    }
  }

  async function addRoom(event) {
    event.preventDefault();

    const count = Number(roomCount);

    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 100
    ) {
      console.error("Number of rooms must be between 1 and 100.");
      return;
    }

    if (!roomTypeId) {
      console.error("Please select a room category.");
      return;
    }

    setSavingRoom(true);

    try {
      await apiFetch("/rooms/bulk", {
        method: "POST",
        body: JSON.stringify({ roomTypeId, count }),
      });

      setRoomCount("1");
      setRoomTypeId("");

      await loadInventory();
    } catch (err) {
      console.error("Failed to add rooms:", err);
    } finally {
      setSavingRoom(false);
    }
  }

  async function deleteSelectedRooms() {
    setRoomInventoryMessage({ type: "", text: "" });

    const count = Number(roomCount);

    if (!roomTypeId) {
      setRoomInventoryMessage({
        type: "error",
        text: "Please select a room category first.",
      });
      return;
    }

    if (!Number.isInteger(count) || count < 1 || count > 100) {
      setRoomInventoryMessage({
        type: "error",
        text: "Number of rooms must be between 1 and 100.",
      });
      return;
    }

    const activeCategoryRooms = rooms
      .filter((room) => room.roomTypeId === roomTypeId && !room.isRetired)
      .sort((a, b) =>
        b.roomNumber.localeCompare(a.roomNumber, undefined, { numeric: true })
      );

    if (activeCategoryRooms.length === 0) {
      setRoomInventoryMessage({
        type: "error",
        text: "No active rooms in this category to delete.",
      });
      return;
    }

    const targets = activeCategoryRooms.slice(0, count);
    const categoryName =
      roomTypes.find((type) => type.id === roomTypeId)?.name || "category";

    const confirmed = window.confirm(
      `Delete ${targets.length} room(s) (${targets
        .map((r) => r.roomNumber)
        .join(", ")}) from ${categoryName}?`
    );

    if (!confirmed) return;

    setSavingRoom(true);

    try {
      for (const room of targets) {
        await apiFetch(`/rooms/${room.id}`, {
          method: "DELETE",
        });
      }

      setRoomCount("1");
      await loadInventory();
      setRoomInventoryMessage({
        type: "success",
        text: `Deleted ${targets.length} room(s) from ${categoryName}.`,
      });
    } catch (err) {
      await loadInventory();
      setRoomInventoryMessage({
        type: "error",
        text: err.message || "Unable to delete one or more rooms.",
      });
    } finally {
      setSavingRoom(false);
    }
  }

  async function toggleRoom(room) {
    try {
      await apiFetch(`/rooms/${room.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: !room.isActive,
        }),
      });

      await loadInventory();
    } catch (err) {
      console.error("Failed to update room status:", err);
    }
  }

  async function retireRoom(room) {
    const confirmed = window.confirm(
      `Permanently retire room ${room.roomNumber}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await apiFetch(`/rooms/${room.id}`, {
        method: "DELETE",
      });

      await loadInventory();
    } catch (err) {
      console.error("Failed to retire room:", err);
    }
  }

  function handleBookingSearch(event) {
    event.preventDefault();

    setBookingPage(1);
    setBookingSearch(bookingSearchInput.trim());
  }

  function clearBookingSearch() {
    setBookingSearchInput("");
    setBookingSearch("");
    setBookingPage(1);
  }

  if (authLoading || !user || user.role !== "ADMIN") {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory text-sm text-sage">
        Loading admin workspace...
      </div>
    );
  }

  const activeNavItem =
    navigation.find((item) => item.id === activeSection) || navigation[0];

  return (
    <main className="min-h-screen bg-ivory text-coffee lg:flex">
      {/* Mobile-only top bar */}
      <div className="flex items-center justify-between border-b border-border bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Back to Home"
            className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 transition hover:text-forest"
          >
            <ChevronLeft size={15} />
          </button>

          <span className="text-xs font-semibold uppercase tracking-wider text-forest">
            {activeNavItem.label}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="grid size-8 place-items-center text-forest"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile-only slide-over drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
          />

          <aside className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <div>
                <p className="text-xs font-semibold text-forest">{user.name}</p>
                <p className="mt-0.5 text-[9px] tracking-widest text-wood">
                  {user.role}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="grid size-8 place-items-center text-stone-500 hover:text-forest"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {navigation.map(({ id, label, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => {
                    setActiveSection(id);
                    setMobileDrawerOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left text-xs transition ${activeSection === id
                    ? "bg-forest text-white"
                    : "text-stone-500 hover:bg-ivory hover:text-forest"
                    }`}
                >
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </nav>

            <div className="border-t border-border-subtle p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  logout();
                }}
                className="flex items-center gap-2 text-xs text-stone-500 transition hover:text-red-600"
              >
                <LogOut size={15} />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-full shrink-0 flex-col border-b border-border bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[260px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <nav className="flex gap-2 overflow-x-auto p-4 lg:flex-1 lg:flex-col">
          <button
            onClick={() => router.push("/")}
            className="mb-3 flex shrink-0 items-center gap-3 border-b border-border-subtle px-3 py-4 text-xs font-semibold text-stone-500 transition hover:text-forest"
          >
            <ChevronLeft size={17} />
            Back to Home
          </button>

          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`flex shrink-0 items-center gap-3 px-4 py-3 text-left text-xs transition ${activeSection === id
                ? "bg-forest text-white"
                : "text-stone-500 hover:bg-ivory hover:text-forest"
                }`}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>

        <div className="hidden border-t border-border-subtle p-5 lg:block">
          <p className="truncate text-xs font-semibold">
            {user.name}
          </p>

          <p className="mt-1 text-[9px] tracking-widest text-wood">
            {user.role}
          </p>

          <button
            onClick={logout}
            className="mt-5 flex items-center gap-2 text-xs text-stone-500 transition hover:text-red-600"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
        {loading ? (
          <div className="py-24 text-center text-sm text-stone-500">
            Loading workspace...
          </div>
        ) : activeSection === "overview" ? (
          <div className="space-y-8">
            {/* Resort branding */}
            <div className="border border-border bg-white p-5">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-forest">
                    Resort name
                  </h2>
                </div>

                <GlobalRefreshButton onClick={refresh} refreshing={loading} />
              </div>

              {brandMessage.text && (
                <p
                  className={`mb-4 border p-3 text-xs ${brandMessage.type === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-green-200 bg-green-50 text-green-800"
                    }`}
                >
                  {brandMessage.text}
                </p>
              )}

              <form
                onSubmit={saveResortName}
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <div className="min-w-0 flex-1">
                  <label className="mb-2 block text-xs font-medium">
                    Display name
                  </label>
                  <input
                    required
                    type="text"
                    minLength={2}
                    maxLength={60}
                    value={brandName}
                    onChange={(event) => setBrandName(event.target.value)}
                    placeholder="e.g. The Estate"
                    className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                </div>
                <button
                  type="submit"
                  disabled={
                    savingBrand ||
                    !brandName.trim() ||
                    brandName.trim() === resortName
                  }
                  className="flex h-11 items-center justify-center gap-2 bg-forest px-6 text-xs font-semibold text-white transition hover:bg-forest-dark disabled:opacity-50"
                >
                  <Save size={14} />
                  {savingBrand ? "Saving..." : "Save name"}
                </button>
              </form>
            </div>

            {/* Operational overview statistics */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Room categories"
                value={dashboard?.totalCategories ?? 0}
                detail={`${dashboard?.activeRooms ?? 0} active physical rooms`}
                icon={BedDouble}
              />

              <StatCard
                title="Blocked rooms"
                value={dashboard?.blockedRooms ?? 0}
                detail="Temporarily out of service"
                icon={Ban}
              />

              <StatCard
                title="Staff accounts"
                value={dashboard?.activeStaff ?? 0}
                detail={`${dashboard?.totalStaff ?? 0} total staff registered`}
                icon={Users}
              />

              <StatCard
                title="Total enquiries"
                value={dashboard?.totalEnquiries ?? 0}
                detail={`${dashboard?.openEnquiries ?? 0} currently open`}
                icon={Inbox}
              />
            </div>

            {/* Bookings */}
            <div className="mt-10">
              <div className="border border-border bg-white">
                <div className="flex items-center justify-between gap-4 border-b border-border-subtle p-5">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl text-forest">
                      Bookings
                    </h2>
                    <p className="mt-1 text-[10px] text-stone-400">
                      {bookingPagination.total} total reservations
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setBookingSearchOpen((open) => !open)
                    }
                    aria-label={
                      bookingSearchOpen
                        ? "Close booking search"
                        : "Search bookings"
                    }
                    title={
                      bookingSearchOpen
                        ? "Close search"
                        : "Search bookings"
                    }
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-forest text-white transition hover:bg-forest-dark"
                  >
                    {bookingSearchOpen ? (
                      <X size={17} />
                    ) : (
                      <Search size={17} />
                    )}
                  </button>
                </div>

                {/* Search */}
                {bookingSearchOpen && (
                  <form
                    onSubmit={handleBookingSearch}
                    className="flex flex-col gap-3 border-b border-border-subtle px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Search
                        size={17}
                        className="shrink-0 text-forest"
                      />

                      <input
                        type="search"
                        placeholder="Search guest name, email, phone or booking ID..."
                        value={bookingSearchInput}
                        onChange={(event) =>
                          setBookingSearchInput(event.target.value)
                        }
                        className="min-w-0 flex-1 bg-transparent py-2 text-xs outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {bookingSearch && (
                        <button
                          type="button"
                          onClick={clearBookingSearch}
                          className="px-3 py-2 text-xs text-stone-500 transition hover:text-forest"
                        >
                          Clear
                        </button>
                      )}

                      <button
                        type="submit"
                        className="bg-forest px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-dark"
                      >
                        Search
                      </button>
                    </div>
                  </form>
                )}

                {/* Error */}
                {bookingError && (
                  <p className="border-b border-red-100 bg-red-50 p-4 text-xs text-red-700">
                    {bookingError}
                  </p>
                )}

                {/* Booking results */}
                {bookingLoading ? (
                  <p className="p-12 text-center text-xs text-stone-400">
                    Loading bookings...
                  </p>
                ) : bookings.length === 0 ? (
                  <p className="p-12 text-center text-xs text-stone-400">
                    {bookingSearch
                      ? "No matching bookings found."
                      : "No bookings yet."}
                  </p>
                ) : (
                  <>
                    <div>
                      {bookings.map((booking) => (
                        <div
                          key={booking.id}
                          className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle p-5 last:border-0"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-coffee">
                              {booking.guestName}
                            </p>

                            <p className="mt-1 text-[10px] text-stone-400">
                              {new Date(
                                booking.checkIn
                              ).toLocaleDateString()}{" "}
                              –{" "}
                              {new Date(
                                booking.checkOut
                              ).toLocaleDateString()}
                            </p>

                            <p className="mt-1 text-[9px] text-stone-400">
                              ID:{" "}
                              {booking.id.slice(0, 8).toUpperCase()}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xs font-semibold text-coffee">
                              {formatCurrency(booking.totalAmount)}
                            </p>

                            <p className="mt-1 text-[9px] text-wood">
                              {booking.status.replaceAll("_", " ")}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    {bookingPagination.totalPages > 1 && (
                      <div className="flex flex-col justify-between gap-4 border-t border-border-subtle px-5 py-5 sm:flex-row sm:items-center">
                        <p className="text-[10px] text-stone-500">
                          Showing {(bookingPage - 1) * 10 + 1}–
                          {Math.min(
                            bookingPage * 10,
                            bookingPagination.total
                          )}{" "}
                          of {bookingPagination.total} bookings
                        </p>

                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            disabled={bookingPage <= 1}
                            onClick={() =>
                              setBookingPage((page) =>
                                Math.max(1, page - 1)
                              )
                            }
                            aria-label="Previous page"
                            className="grid size-9 place-items-center border border-border text-forest transition hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ChevronLeft size={16} />
                          </button>

                          {getBookingPages(
                            bookingPage,
                            bookingPagination.totalPages
                          ).map((page, index) =>
                            page === "..." ? (
                              <span
                                key={`ellipsis-${index}`}
                                className="px-2 text-xs text-stone-400"
                              >
                                ...
                              </span>
                            ) : (
                              <button
                                type="button"
                                key={page}
                                onClick={() => setBookingPage(page)}
                                aria-current={
                                  bookingPage === page
                                    ? "page"
                                    : undefined
                                }
                                className={`grid size-9 place-items-center border text-xs transition ${bookingPage === page
                                  ? "border-forest bg-forest text-white"
                                  : "border-border text-coffee hover:bg-ivory"
                                  }`}
                              >
                                {page}
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            disabled={
                              bookingPage >=
                              bookingPagination.totalPages
                            }
                            onClick={() =>
                              setBookingPage((page) =>
                                Math.min(
                                  bookingPagination.totalPages,
                                  page + 1
                                )
                              )
                            }
                            aria-label="Next page"
                            className="grid size-9 place-items-center border border-border text-forest transition hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ) : activeSection === "sales" ? (
          <SalesAnalytics
            onRefresh={refresh}
            refreshing={loading}
            refreshButton={
              <GlobalRefreshButton onClick={refresh} refreshing={loading} />
            }
          />
        ) : activeSection === "matrix" ? (
          <AvailabilityMatrix
            onRefresh={refresh}
            refreshing={loading}
            refreshButton={
              <GlobalRefreshButton onClick={refresh} refreshing={loading} />
            }
          />
        ) : activeSection === "enquiries" ? (
          <EnquiryInbox
            showRefresh={false}
            onRefresh={refresh}
            refreshing={loading}
            refreshButton={
              <GlobalRefreshButton onClick={refresh} refreshing={loading} />
            }
          />
        ) : activeSection === "promos" ? (
          <PromoCodes
            onRefresh={refresh}
            refreshing={loading}
            refreshButton={
              <GlobalRefreshButton onClick={refresh} refreshing={loading} />
            }
          />
        ) : activeSection === "staff" ? (
          <div className="space-y-10">
            {staffMessage.text && (
              <p
                className={`border p-4 text-xs ${staffMessage.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-green-200 bg-green-50 text-green-800"
                  }`}
              >
                {staffMessage.text}
              </p>
            )}

            {/* Create staff account */}
            <section>
              <div className="mb-5 flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl text-forest">
                  Add staff account
                </h2>
                <GlobalRefreshButton onClick={refresh} refreshing={loading} />
              </div>

              <form
                onSubmit={createStaffMember}
                className="grid gap-4 border border-border bg-white p-5 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div>
                  <label className="mb-2 block text-xs font-semibold">Full name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Ananya Rao"
                    value={newStaff.name}
                    onChange={(e) => setNewStaff((s) => ({ ...s, name: e.target.value }))}
                    className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">Email</label>
                  <input
                    required
                    type="email"
                    placeholder="ananya@resort.in"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff((s) => ({ ...s, email: e.target.value }))}
                    className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">Phone (optional)</label>
                  <input
                    type="tel"
                    placeholder="+919876543210"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff((s) => ({ ...s, phone: e.target.value }))}
                    className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">Role</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff((s) => ({ ...s, role: e.target.value }))}
                    className="h-11 w-full border border-border bg-white px-3 text-sm outline-none focus:border-forest"
                  >
                    <option value="RESERVATIONS">Reservations</option>
                    <option value="SALES">Sales</option>
                    <option value="GM">General Manager</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold">Initial password</label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    placeholder="Min 8 characters"
                    value={newStaff.password}
                    onChange={(e) => setNewStaff((s) => ({ ...s, password: e.target.value }))}
                    className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingStaff}
                  className="flex h-11 items-center justify-center gap-2 bg-forest px-5 text-xs font-semibold text-white transition hover:bg-forest-dark disabled:opacity-50 sm:col-span-2 lg:col-span-5"
                >
                  <Plus size={15} />
                  {savingStaff ? "Creating..." : "Create staff account"}
                </button>
              </form>
            </section>

            {/* Admin password reset panel */}
            {resetTarget && (
              <section className="border border-forest/30 bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display text-xl text-forest">
                    Reset password for {resetTarget.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(null);
                      setResetPasswordValue("");
                    }}
                    className="text-stone-400 hover:text-coffee"
                  >
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleAdminPasswordReset} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    required
                    type="password"
                    minLength={8}
                    placeholder="Enter new password (min 8 characters)"
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    className="h-11 flex-1 border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                  <button
                    type="submit"
                    className="h-11 bg-forest px-6 text-xs font-semibold text-white transition hover:bg-forest-dark"
                  >
                    Set new password
                  </button>
                </form>
              </section>
            )}

            {/* Staff directory */}
            <section>
              <div className="mb-5">
                <h2 className="font-display text-2xl text-forest">
                  Staff accounts
                </h2>
              </div>

              <div className="overflow-x-auto border border-border bg-white">
                <table className="w-full min-w-[780px] text-left">
                  <thead className="border-b border-border-subtle bg-ivory/60 text-[10px] uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-5 py-4">Name</th>
                      <th className="px-5 py-4">Email</th>
                      <th className="px-5 py-4">Phone</th>
                      <th className="px-5 py-4">Role</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {staffList.map((member) => {
                      const edit = staffEdits[member.id] || member;
                      const isSelf = member.id === user.id;

                      return (
                        <tr key={member.id} className="border-b border-border-subtle last:border-0">
                          <td className="px-5 py-4">
                            <input
                              type="text"
                              value={edit.name}
                              onChange={(e) =>
                                setStaffEdits((prev) => ({
                                  ...prev,
                                  [member.id]: { ...edit, name: e.target.value },
                                }))
                              }
                              className="w-40 border border-border px-2.5 py-1.5 text-xs outline-none focus:border-forest"
                            />
                          </td>

                          <td className="px-5 py-4">
                            <input
                              type="email"
                              value={edit.email}
                              onChange={(e) =>
                                setStaffEdits((prev) => ({
                                  ...prev,
                                  [member.id]: { ...edit, email: e.target.value },
                                }))
                              }
                              className="w-48 border border-border px-2.5 py-1.5 text-xs outline-none focus:border-forest"
                            />
                          </td>

                          <td className="px-5 py-4">
                            <input
                              type="tel"
                              placeholder="—"
                              value={edit.phone}
                              onChange={(e) =>
                                setStaffEdits((prev) => ({
                                  ...prev,
                                  [member.id]: { ...edit, phone: e.target.value },
                                }))
                              }
                              className="w-36 border border-border px-2.5 py-1.5 text-xs outline-none focus:border-forest"
                            />
                          </td>

                          <td className="px-5 py-4">
                            <select
                              value={edit.role}
                              onChange={(e) =>
                                setStaffEdits((prev) => ({
                                  ...prev,
                                  [member.id]: { ...edit, role: e.target.value },
                                }))
                              }
                              className="border border-border bg-white px-2.5 py-1.5 text-xs outline-none focus:border-forest"
                            >
                              <option value="RESERVATIONS">RESERVATIONS</option>
                              <option value="SALES">SALES</option>
                              <option value="GM">GM</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          </td>

                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() => toggleStaffActive(member)}
                              className={`text-[10px] font-semibold underline-offset-2 hover:underline ${member.isActive ? "text-green-700" : "text-amber-700"
                                }`}
                            >
                              {member.isActive ? "Active" : "Inactive"}
                            </button>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => saveStaffMember(member.id)}
                                title="Save changes"
                                className="flex items-center gap-1 text-xs font-semibold text-forest hover:text-wood"
                              >
                                <Save size={14} />
                                Save
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(member);
                                  setResetPasswordValue("");
                                }}
                                title="Reset password"
                                className="text-wood hover:text-forest"
                              >
                                <KeyRound size={15} />
                              </button>

                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => deleteStaffMember(member)}
                                  title="Delete account"
                                  className="text-red-500 hover:text-red-700"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Create room category */}
            <section>
              <div className="mb-5 flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl text-forest">
                  Create room category
                </h2>
                <GlobalRefreshButton onClick={refresh} refreshing={loading} />
              </div>

              <form
                onSubmit={createRoomType}
                className="grid gap-4 border border-border bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {[
                  ["name", "Category name", "e.g. Premium Suite"],
                  ["roomPrefix", "Room prefix", "e.g. PS"],
                  ["startingNumber", "Starting number", "101"],
                  ["maxGuests", "Maximum guests", "2"],
                  ["area", "Room area (sq. ft.)", "e.g. 450"],
                  ["amenities", "Amenities (comma separated)", "Wi-Fi, AC, Smart TV"],
                ].map(([field, label, placeholder]) => (
                  <div key={field}>
                    <label className="mb-2 block text-xs font-semibold">
                      {label}
                    </label>
                    <input
                      required
                      type={
                        ["startingNumber", "maxGuests", "area"].includes(field)
                          ? "number"
                          : "text"
                      }
                      min={
                        ["startingNumber", "maxGuests", "area"].includes(field)
                          ? 1
                          : undefined
                      }
                      max={
                        field === "startingNumber"
                          ? 999999
                          : field === "maxGuests"
                            ? 50
                            : undefined
                      }
                      maxLength={field === "roomPrefix" ? 6 : undefined}
                      value={newRoomType[field]}
                      onChange={(event) =>
                        setNewRoomType((current) => ({
                          ...current,
                          [field]: event.target.value,
                        }))
                      }
                      placeholder={placeholder}
                      className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                    />
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={savingRoomType}
                  className="flex h-11 items-center justify-center gap-2 bg-forest px-5 text-xs font-semibold text-white transition hover:bg-forest-dark disabled:opacity-50 sm:col-span-2 lg:col-span-4"
                >
                  <Plus size={15} />
                  {savingRoomType ? "Creating..." : "Create category"}
                </button>
              </form>
            </section>

            {/* Room categories */}
            <section>
              <div className="mb-5">
                <h2 className="font-display text-2xl text-forest">
                  Room categories
                </h2>
              </div>

              <div className="overflow-x-auto border border-border bg-white">
                <table className="w-full min-w-[780px] text-left">
                  <thead className="border-b border-border-subtle bg-ivory/60 text-[10px] uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-5 py-4">Room category</th>
                      <th className="px-5 py-4">Area / Amenities</th>
                      <th className="px-5 py-4">Prefix / Room number</th>
                      <th className="px-5 py-4">Price (₹)</th>
                      <th className="px-5 py-4">Maximum guests</th>
                      <th className="px-5 py-4">Save</th>
                      <th className="px-5 py-4 text-center">Delete</th>
                    </tr>
                  </thead>

                  <tbody>
                    {roomTypes.map((type) => {
                      const edit = categoryEdits[type.id] || {
                        area: type.area == null ? "" : String(type.area),
                        amenities: (type.amenities || []).join(", "),
                        roomPrefix: type.roomPrefix || "",
                        startingNumber: String(type.startingNumber ?? 101),
                        price: "",
                        maxGuests: String(type.maxGuests),
                      };
                      const isSaving = savingCategoryId === type.id;

                      const updateField = (field, value) =>
                        setCategoryEdits((current) => ({
                          ...current,
                          [type.id]: {
                            ...edit,
                            [field]: value,
                          },
                        }));

                      return (
                        <tr
                          key={type.id}
                          className="border-b border-border-subtle last:border-0"
                        >
                          <td className="px-5 py-4">
                            <p className="text-xs font-semibold">
                              {type.name}
                            </p>

                            <p className="mt-1 text-[10px] text-stone-400">
                              {type.isActive ? "Active" : "Inactive"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-2">
                              <input
                                type="number"
                                min="1"
                                placeholder="Area in sq. ft."
                                value={edit.area}
                                onChange={(event) =>
                                  updateField("area", event.target.value)
                                }
                                className="w-28 border border-border px-2 py-2 text-xs outline-none focus:border-forest"
                              />

                              <input
                                type="text"
                                placeholder="Wi-Fi, AC, Smart TV..."
                                value={edit.amenities}
                                onChange={(event) =>
                                  updateField("amenities", event.target.value)
                                }
                                className="w-64 border border-border px-2 py-2 text-xs outline-none focus:border-forest"
                              />
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <input
                                value={edit.roomPrefix}
                                onChange={(event) =>
                                  updateField("roomPrefix", event.target.value)
                                }
                                maxLength={6}
                                placeholder="DR"
                                className="w-16 border border-border px-2 py-2 text-xs uppercase outline-none focus:border-forest"
                              />

                              <input
                                type="number"
                                min="1"
                                max="999999"
                                value={edit.startingNumber}
                                onChange={(event) =>
                                  updateField(
                                    "startingNumber",
                                    event.target.value
                                  )
                                }
                                className="w-20 border border-border px-2 py-2 text-xs outline-none focus:border-forest"
                              />
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <input
                              type="number"
                              min="1"
                              max="1000000"
                              placeholder="e.g. 7000"
                              value={edit.price}
                              onChange={(event) =>
                                updateField("price", event.target.value)
                              }
                              className="w-28 border border-border px-3 py-2 text-sm outline-none focus:border-forest"
                            />
                          </td>

                          <td className="px-5 py-4">
                            <input
                              type="number"
                              min="1"
                              max="50"
                              value={edit.maxGuests}
                              onChange={(event) =>
                                updateField("maxGuests", event.target.value)
                              }
                              className="w-20 border border-border px-3 py-2 text-sm outline-none focus:border-forest"
                            />
                          </td>

                          <td className="px-5 py-4">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => saveCategoryRow(type.id)}
                              className="flex items-center gap-1.5 bg-forest px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-forest-dark disabled:opacity-50"
                            >
                              <Save size={14} />
                              {isSaving ? "Saving..." : "Save"}
                            </button>
                          </td>

                          <td className="px-5 py-4 text-center align-middle">
                            <button
                              type="button"
                              onClick={() => deleteRoomType(type.id, type.name)}
                              title="Delete category"
                              aria-label="Delete category"
                              className="inline-flex items-center justify-center p-2 text-red-600 transition-colors hover:bg-red-50"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Add / delete rooms */}
            <section>
              <div className="mb-5">
                <h2 className="font-display text-2xl text-forest">
                  Manage room count
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  Select a category and enter how many rooms to add or delete.
                </p>
              </div>
              {roomInventoryMessage.text && (
                <p
                  className={`mb-4 border p-3 text-xs ${roomInventoryMessage.type === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-green-200 bg-green-50 text-green-800"
                    }`}
                >
                  {roomInventoryMessage.text}
                </p>
              )}
              <form
                onSubmit={addRoom}
                className="grid gap-4 border border-border bg-white p-5 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
              >
                <div>
                  <label className="mb-2 block text-xs font-semibold">
                    Room category
                  </label>
                  <select
                    required
                    value={roomTypeId}
                    onChange={(event) =>
                      setRoomTypeId(event.target.value)
                    }
                    className="h-11 w-full border border-border bg-white px-3 text-sm outline-none focus:border-forest"
                  >
                    <option value="">Select category</option>
                    {roomTypes
                      .filter((type) => type.isActive)
                      .map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold">
                    Number of rooms
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100"
                    value={roomCount}
                    onChange={(event) =>
                      setRoomCount(event.target.value)
                    }
                    className="h-11 w-full border border-border px-3 text-sm outline-none focus:border-forest"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingRoom}
                  className="flex h-11 items-center justify-center gap-2 bg-forest px-5 text-xs font-semibold text-white transition hover:bg-forest-dark disabled:opacity-50"
                >
                  <Plus size={15} />
                  {savingRoom ? "Working..." : "Add rooms"}
                </button>
                <button
                  type="button"
                  disabled={savingRoom}
                  onClick={deleteSelectedRooms}
                  className="flex h-11 items-center justify-center gap-2 border border-red-600 bg-white px-5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  Delete room
                </button>
              </form>
            </section>

            {/* Physical rooms matrix grouped by category */}
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl text-forest">
                    Physical rooms
                  </h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Block, reactivate or retire individual rooms.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-stone-500">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-green-600" />
                    Active
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-amber-500" />
                    Blocked
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-stone-300" />
                    Retired
                  </span>
                </div>
              </div>
              {rooms.length === 0 ? (
                <div className="border border-border bg-white p-8 text-center text-xs text-stone-400">
                  No physical rooms registered.
                </div>
              ) : (
                <div className="space-y-8">
                  {(() => {
                    const categoryOrder = [
                      "DELUXE ROOM",
                      "DELUXE VILLA",
                      "ROOM",
                      "VILLA",
                    ];
                    const groupsMap = new Map();
                    for (const type of roomTypes) {
                      groupsMap.set(type.id, {
                        id: type.id,
                        name: type.name,
                        rooms: [],
                      });
                    }
                    for (const room of rooms) {
                      const key = room.roomTypeId || room.roomType?.id || "other";
                      if (!groupsMap.has(key)) {
                        groupsMap.set(key, {
                          id: key,
                          name: room.roomType?.name || "Other",
                          rooms: [],
                        });
                      }
                      groupsMap.get(key).rooms.push(room);
                    }
                    const sortedGroups = [...groupsMap.values()]
                      .filter((group) => group.rooms.length > 0)
                      .sort((a, b) => {
                        const aUpper = a.name.toUpperCase();
                        const bUpper = b.name.toUpperCase();
                        const aIdx = categoryOrder.indexOf(aUpper);
                        const bIdx = categoryOrder.indexOf(bUpper);
                        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
                        if (aIdx !== -1) return -1;
                        if (bIdx !== -1) return 1;
                        return a.name.localeCompare(b.name);
                      });
                    return sortedGroups.map((group) => {
                      const activeCount = group.rooms.filter(
                        (r) => !r.isRetired && r.isActive
                      ).length;
                      return (
                        <div key={group.id} className="space-y-3">
                          <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                            <h3 className="font-display text-lg capitalize text-forest">
                              {group.name.toLowerCase()}
                            </h3>
                            <span className="text-[11px] text-stone-400">
                              {activeCount} active / {group.rooms.length} total
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                            {group.rooms.map((room) => {
                              const statusLabel = room.isRetired
                                ? "Retired"
                                : room.isActive
                                  ? "Active"
                                  : "Blocked";
                              const cardClasses = room.isRetired
                                ? "border-stone-200 bg-stone-50/80 text-stone-400"
                                : room.isActive
                                  ? "border-green-300 bg-green-50/50 text-coffee"
                                  : "border-amber-300 bg-amber-50/70 text-coffee";
                              const statusTextClasses = room.isRetired
                                ? "text-stone-400"
                                : room.isActive
                                  ? "text-green-700"
                                  : "text-amber-700";
                              return (
                                <div
                                  key={room.id}
                                  className={`flex flex-col justify-between border p-4 transition ${cardClasses}`}
                                >
                                  <div>
                                    <div className="flex items-start justify-between gap-2">
                                      {editingRoomId === room.id ? (
                                        <input
                                          type="text"
                                          autoFocus
                                          maxLength={20}
                                          value={editingRoomNumber}
                                          onChange={(event) => setEditingRoomNumber(event.target.value)}
                                          onBlur={() => saveRoomNumber(room)}
                                          onKeyDown={(event) => {
                                            if (event.key === "Enter") {
                                              event.preventDefault();
                                              saveRoomNumber(room);
                                            } else if (event.key === "Escape") {
                                              setEditingRoomId(null);
                                            }
                                          }}
                                          className="w-24 border border-forest bg-white px-1.5 py-0.5 text-sm font-semibold uppercase text-coffee outline-none"
                                        />
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={room.isRetired || savingRoomNumberId === room.id}
                                          onClick={() => startEditingRoomNumber(room)}
                                          title={room.isRetired ? "Retired room" : "Click to change room number"}
                                          className="text-left text-sm font-semibold underline decoration-dotted underline-offset-4 hover:text-forest disabled:cursor-default disabled:no-underline"
                                        >
                                          {savingRoomNumberId === room.id ? "Saving..." : room.roomNumber}
                                        </button>
                                      )}
                                      <span
                                        className={`text-[10px] font-semibold uppercase tracking-wider ${statusTextClasses}`}
                                      >
                                        {statusLabel}
                                      </span>
                                    </div>
                                    <p className="mt-1 truncate text-[10px] text-stone-500">
                                      {room.roomType?.name || group.name}
                                    </p>
                                  </div>
                                  {!room.isRetired && (
                                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-black/5 pt-3">
                                      <button
                                        type="button"
                                        onClick={() => toggleRoom(room)}
                                        title={
                                          room.isActive
                                            ? "Block room"
                                            : "Activate room"
                                        }
                                        aria-label={
                                          room.isActive
                                            ? `Block ${room.roomNumber}`
                                            : `Activate ${room.roomNumber}`
                                        }
                                        className="grid size-8 place-items-center border border-border bg-white text-wood transition hover:border-forest hover:text-forest"
                                      >
                                        <Ban size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => retireRoom(room)}
                                        title="Retire room"
                                        aria-label={`Retire ${room.roomNumber}`}
                                        className="grid size-8 place-items-center border border-border bg-white text-red-500 transition hover:border-red-500 hover:bg-red-50 hover:text-red-700"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </section>
          </div>
        )}
      </section>
    </main>
  );
}
