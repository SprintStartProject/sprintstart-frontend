export const PROJECT_ID = "11111111-1111-4111-8111-111111111111";

export const ME = {
  id: "22222222-2222-4222-8222-222222222222",
  authId: "demo-auth",
  username: "pia.schulz",
  email: "pia.schulz@example.com",
  firstName: "Pia",
  lastName: "Schulz",
  permissionGroup: "PM",
  enabled: true,
  profileIcon: null,
  hasCompletedOnboarding: true,
  projectRoles: [],
  projectIds: [PROJECT_ID],
  projects: [{ id: PROJECT_ID, name: "Payments" }],
};

export const PROJECTS = [
  {
    id: PROJECT_ID,
    name: "Payments",
    description: "Settlement, netting and bank connections",
    manager: null,
    sources: [],
    users: [],
  },
];

export const MANAGED_PROJECTS = [
  {
    id: PROJECT_ID,
    name: "Payments",
    description: "Settlement, netting and bank connections",
    memberCount: 7,
    industry: "Fintech",
    industryConfidence: "high",
    industryCustom: false,
  },
];

export const MY_OVERVIEW = {
  userId: ME.id,
  firstname: ME.firstName,
  lastname: ME.lastName,
  project: { id: PROJECT_ID, name: "Payments" },
  roles: [{ id: "r-pm", name: "Product Manager", description: "Owns the payments roadmap." }],
  skills: [],
  progressPercentage: 1,
  currentPhase: null,
  currentStep: null,
  hasFeedback: false,
};
