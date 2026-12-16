// Sample reference data used in Experiment 3 for route coordinates, stops,
// and role-specific UI previews. Bus schedules themselves are loaded live from MongoDB (/api/buses).

export const sampleBusRoutes = {
  "CR-08": {
    stops: [
      { name: "City Centre Terminal", time: "07:45 AM", lat: 10.7867, lng: 79.1378 },
      { name: "University Avenue", time: "07:58 AM", lat: 10.7795, lng: 79.1462 },
      { name: "Medical College Junction", time: "08:06 AM", lat: 10.7712, lng: 79.1538 },
      { name: "Main Campus Gate", time: "08:15 AM", lat: 10.7641, lng: 79.1625 },
    ],
    etaMinutes: 11,
    driverName: "Karthik Raja",
    capacity: 48,
    occupied: 36,
  },
  "CR-12": {
    stops: [
      { name: "North Park Stand", time: "08:00 AM", lat: 10.7991, lng: 79.1444 },
      { name: "Collectorate Stop", time: "08:14 AM", lat: 10.7852, lng: 79.1501 },
      { name: "Engineering Block", time: "08:25 AM", lat: 10.7724, lng: 79.1589 },
      { name: "Main Campus Gate", time: "08:32 AM", lat: 10.7641, lng: 79.1625 },
    ],
    etaMinutes: 18,
    driverName: "Senthil Nathan",
    capacity: 45,
    occupied: 31,
  },
  "CR-03": {
    stops: [
      { name: "Lake Road Bus Bay", time: "08:10 AM", lat: 10.7748, lng: 79.1235 },
      { name: "Lake Road Junction", time: "08:22 AM", lat: 10.7704, lng: 79.1369 },
      { name: "South Bypass Circle", time: "08:36 AM", lat: 10.7662, lng: 79.1495 },
      { name: "Main Campus Gate", time: "08:48 AM", lat: 10.7641, lng: 79.1625 },
    ],
    etaMinutes: 7,
    driverName: "Muruganandam S",
    capacity: 50,
    occupied: 42,
  },
};

export const defaultRouteMeta = {
  stops: [
    { name: "Origin Stand", time: "07:50 AM", lat: 10.785, lng: 79.138 },
    { name: "Midway Junction", time: "08:10 AM", lat: 10.774, lng: 79.15 },
    { name: "Main Campus Gate", time: "08:30 AM", lat: 10.7641, lng: 79.1625 },
  ],
  etaMinutes: 14,
  driverName: "Campus Driver",
  capacity: 45,
  occupied: 28,
};

export const samplePassengers = [
  { id: "P-101", name: "Rithika M", role: "Student", stop: "University Avenue", status: "Boarding" },
  { id: "P-102", name: "Aravind Kumar", role: "Student", stop: "City Centre Terminal", status: "Boarded" },
  { id: "P-103", name: "Dr. Priya S", role: "Faculty", stop: "Medical College Junction", status: "Boarding" },
  { id: "P-104", name: "Divya Bharathi", role: "Student", stop: "University Avenue", status: "Absent" },
  { id: "P-105", name: "Prof. Mohan R", role: "Faculty", stop: "City Centre Terminal", status: "Boarded" },
];

export const sampleRoleNotifications = {
  Student: [
    {
      id: "sn-1",
      title: "Bus CR-08 departed City Centre Terminal",
      detail: "Estimated arrival at University Avenue in 11 minutes.",
      time: "07:46 AM",
      tone: "info",
    },
    {
      id: "sn-2",
      title: "Morning delay advisory protocol",
      detail: "If your bus is delayed, submit a Class Advisor lateness alert from Commute Actions.",
      time: "Campus policy",
      tone: "warning",
    },
  ],
  Faculty: [
    {
      id: "fn-1",
      title: "Faculty morning shuttle operating on schedule",
      detail: "Route CR-08 and CR-12 stop at Main Campus Gate and Engineering Block.",
      time: "07:35 AM",
      tone: "info",
    },
    {
      id: "fn-2",
      title: "Transport coordination desk open",
      detail: "Use Messages & Issues to report stop congestion or shuttle timing requests.",
      time: "Admin desk",
      tone: "warning",
    },
  ],
  Driver: [
    {
      id: "dn-1",
      title: "Pre-trip inspection checklist ready",
      detail: "Confirm passenger count and tap Start Trip before leaving the terminal.",
      time: "07:30 AM",
      tone: "info",
    },
    {
      id: "dn-2",
      title: "Student pickup & absence updates",
      detail: "1 student marked absent at University Avenue today.",
      time: "07:42 AM",
      tone: "warning",
    },
  ],
  Admin: [
    {
      id: "an-1",
      title: "MongoDB fleet sync active",
      detail: "Bus schedules created or edited here persist directly to MongoDB.",
      time: "Live API",
      tone: "info",
    },
    {
      id: "an-2",
      title: "Replacement bus standby",
      detail: "Reserve bus CR-19 is stationed at Main Campus Bay for emergency dispatch.",
      time: "Fleet standby",
      tone: "warning",
    },
  ],
};
