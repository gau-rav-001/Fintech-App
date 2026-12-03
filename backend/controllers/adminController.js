// backend/controllers/adminController.js
const Admin    = require("../models/Admin");
const User     = require("../models/User");
const Advisor  = require("../models/Advisor");
const Content  = require("../models/Content");
const AuditLog = require("../models/AuditLog");
const db       = require("../config/db");
const { signToken, buildPayload } = require("../utils/jwt");
const { generateOTP, saveOTP, verifyOTP } = require("../utils/otp");
const { sendOTPEmail, sendAdvisorApprovalStatusEmail } = require("../utils/email");
const { ok, fail } = require("../utils/response");

// ── Admin session cookie ──────────────────────────────────────────────────────
const ADMIN_COOKIE = "sf_admin_token";
const ADMIN_COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  maxAge:   4 * 60 * 60 * 1000,   // 4 hours for admin sessions
  path:     "/",
};

// ── Email whitelist ───────────────────────────────────────────────────────────
// Only emails listed in ADMIN_ALLOWED_EMAILS (comma-separated) can log in.
// This is enforced BEFORE the password check so no DB timing info leaks.
function isAllowedAdminEmail(email) {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || "kumbharegaurav100@gmail.com";
  const allowed = raw.split(",").map(e => e.trim().toLowerCase());
  return allowed.includes(email.toLowerCase());
}

// ── POST /api/admin/login — Step 1: check whitelist + credentials, send OTP ──
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Whitelist check first — unknown emails get the same generic error
    if (!isAllowedAdminEmail(email)) {
      // Still run a dummy compare to prevent timing-based email enumeration
      await Admin.comparePassword(
        "$2b$12$dummyhashtopreventtimingattack00000000000000000",
        password
      ).catch(() => {});
      return fail(res, "Invalid email or password.", 401);
    }

    const admin = await Admin.findByEmailWithPassword(email);

    if (!admin || !admin.isActive) {
      await Admin.comparePassword(
        "$2b$12$dummyhashtopreventtimingattack00000000000000000",
        password
      ).catch(() => {});
      return fail(res, "Invalid email or password.", 401);
    }

    const match = await Admin.comparePassword(admin.passwordHash, password);
    if (!match) return fail(res, "Invalid email or password.", 401);

    // Credentials valid — send OTP via Ethereal (dev) or Resend (prod)
    const otp = generateOTP();
    await saveOTP(`admin:${email}`, otp);
    await sendOTPEmail(email, otp, admin.fullName || "Admin");

    return ok(res, { email, requiresOTP: true }, "OTP sent to your registered email.");
  } catch (err) {
    console.error("adminLogin:", err);
    return fail(res, "Login failed.", 500);
  }
};

// ── POST /api/admin/verify-otp — Step 2: verify OTP, issue session cookie ────
const adminVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // Re-check whitelist on verify too (belt + suspenders)
    if (!isAllowedAdminEmail(email)) {
      return fail(res, "Access denied.", 403);
    }

    const result = await verifyOTP(`admin:${email}`, otp);
    if (!result.valid) return fail(res, result.error, 400);

    const admin = await Admin.findByEmailWithPassword(email);
    if (!admin || !admin.isActive) return fail(res, "Admin account not found.", 404);

    const { passwordHash: _, ...safeAdmin } = admin;
    const token = signToken(buildPayload({ ...safeAdmin, role: "admin" }));

    res.cookie(ADMIN_COOKIE, token, ADMIN_COOKIE_OPTS);
    return ok(res, { admin: safeAdmin }, "Admin login successful.");
  } catch (err) {
    console.error("adminVerifyOTP:", err);
    return fail(res, "OTP verification failed.", 500);
  }
};

// ── POST /api/admin/logout ────────────────────────────────────────────────────
const adminLogout = (req, res) => {
  res.clearCookie(ADMIN_COOKIE, { httpOnly: true, path: "/" });
  return ok(res, {}, "Logged out.");
};

const getAdminMe = (req, res) => ok(res, { admin: req.user });

// ── GET /api/admin/users ──────────────────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, search = "", profileComplete } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const pcFilter = profileComplete !== undefined
      ? profileComplete === "true" : undefined;

    const { users, total } = await User.findAll({
      page: parseInt(page), limit, search, profileComplete: pcFilter,
    });

    return ok(res, {
      users,
      pagination: {
        page: parseInt(page), limit, total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("getAllUsers:", err);
    return fail(res, "Failed to fetch users.", 500);
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return fail(res, "User not found.", 404);
    return ok(res, { user });
  } catch (err) {
    console.error("getUserById:", err);
    if (err.code === "22P02") return fail(res, "Invalid user ID format.", 400);
    return fail(res, "Failed to fetch user.", 500);
  }
};

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
const getPlatformStats = async (req, res) => {
  try {
    const [userResult, advisorResult] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*)                                                         AS total_users,
          COUNT(*) FILTER (WHERE is_profile_complete = TRUE)              AS completed_profiles,
          COUNT(*) FILTER (WHERE provider = 'google')                     AS google_users,
          COUNT(*) FILTER (WHERE provider = 'email')                      AS email_users,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') AS new_this_week
        FROM users
      `),
      db.query(`
        SELECT
          COUNT(*)                                               AS total_advisors,
          COUNT(*) FILTER (WHERE approval_status = 'pending')   AS pending_advisors,
          COUNT(*) FILTER (WHERE approval_status = 'approved')  AS approved_advisors,
          COUNT(*) FILTER (WHERE approval_status = 'rejected')  AS rejected_advisors,
          COUNT(*) FILTER (WHERE approval_status = 'suspended') AS suspended_advisors
        FROM advisors
      `),
    ]);

    const s = userResult.rows[0];
    const a = advisorResult.rows[0];
    const total     = parseInt(s.total_users, 10) || 0;
    const completed = parseInt(s.completed_profiles, 10) || 0;

    return ok(res, {
      totalUsers:         total,
      completedProfiles:  completed,
      incompleteProfiles: total - completed,
      googleUsers:        parseInt(s.google_users, 10) || 0,
      emailUsers:         parseInt(s.email_users, 10) || 0,
      newThisWeek:        parseInt(s.new_this_week, 10) || 0,
      completionRate:     total > 0 ? Math.round((completed / total) * 100) : 0,

      // Advisor stats
      totalAdvisors:      parseInt(a.total_advisors, 10) || 0,
      pendingAdvisors:    parseInt(a.pending_advisors, 10) || 0,
      approvedAdvisors:   parseInt(a.approved_advisors, 10) || 0,
      rejectedAdvisors:   parseInt(a.rejected_advisors, 10) || 0,
      suspendedAdvisors:  parseInt(a.suspended_advisors, 10) || 0,
    });
  } catch (err) {
    console.error("getPlatformStats:", err);
    return fail(res, "Failed to fetch stats.", 500);
  }
};

// ── GET /api/admin/advisors ───────────────────────────────────────────────────
const getAllAdvisors = async (req, res) => {
  try {
    const { page = 1, search = "", status, firmName } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);

    const [{ advisors, total }, counts] = await Promise.all([
      Advisor.findAll({
        page: parseInt(page),
        limit,
        search,
        status: status && status !== "all" ? status : undefined,
        firmName,
      }),
      db.query(`
        SELECT
          COUNT(*)                                               AS total,
          COUNT(*) FILTER (WHERE approval_status = 'pending')   AS pending,
          COUNT(*) FILTER (WHERE approval_status = 'approved')  AS approved,
          COUNT(*) FILTER (WHERE approval_status = 'rejected')  AS rejected,
          COUNT(*) FILTER (WHERE approval_status = 'suspended') AS suspended
        FROM advisors
      `),
    ]);

    const c = counts.rows[0];
    return ok(res, {
      advisors,
      stats: {
        total:     parseInt(c.total, 10) || 0,
        pending:   parseInt(c.pending, 10) || 0,
        approved:  parseInt(c.approved, 10) || 0,
        rejected:  parseInt(c.rejected, 10) || 0,
        suspended: parseInt(c.suspended, 10) || 0,
      },
      pagination: {
        page: parseInt(page),
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    console.error("getAllAdvisors:", err);
    return fail(res, "Failed to fetch advisors.", 500);
  }
};

// ── GET /api/admin/advisors/:id ───────────────────────────────────────────────
const getAdvisorById = async (req, res) => {
  try {
    const advisor = await Advisor.findById(req.params.id);
    if (!advisor) return fail(res, "Advisor not found.", 404);
    return ok(res, { advisor });
  } catch (err) {
    console.error("getAdvisorById:", err);
    if (err.code === "22P02") return fail(res, "Invalid advisor ID format.", 400);
    return fail(res, "Failed to fetch advisor.", 500);
  }
};

// ── PUT /api/admin/advisors/:id/approval ──────────────────────────────────────
const updateAdvisorApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason = "", suspensionReason = "", verifyEmail = true } = req.body;

    const validStatuses = ["approved", "rejected", "suspended", "pending"];
    if (!validStatuses.includes(status)) {
      return fail(res, `Invalid approval status. Must be one of: ${validStatuses.join(", ")}`, 400);
    }

    const advisor = await Advisor.findById(id);
    if (!advisor) {
      return fail(res, "Advisor not found.", 404);
    }

    const updated = await Advisor.updateApprovalStatus(id, {
      approvalStatus: status,
      rejectionReason: status === "rejected" ? (rejectionReason || "Credentials could not be verified by compliance.") : "",
      suspensionReason: status === "suspended" ? (suspensionReason || "Account suspended by platform compliance.") : "",
      approvedBy: req.user ? req.user.id : null,
      approvedAt: status === "approved" ? new Date() : null,
    });

    if (status === "approved" && verifyEmail) {
      await Advisor.verifyAdvisorEmail(id);
      updated.isEmailVerified = true;
    }

    // Record audit log (non-blocking)
    AuditLog.create({
      actorType:    "admin",
      actorId:      req.user ? req.user.id : "00000000-0000-0000-0000-000000000000",
      action:       `ADVISOR_${status.toUpperCase()}`,
      resourceType: "advisor",
      resourceId:   id,
      details: {
        advisorEmail: advisor.email,
        previousStatus: advisor.approvalStatus,
        newStatus: status,
        rejectionReason,
        suspensionReason,
      },
      ipAddress:    req.ip || "",
      userAgent:    req.headers["user-agent"] || "",
    }).catch(err => console.warn("Audit log warning (advisor approval):", err.message));

    // Send email notification (non-blocking)
    if (status === "approved" || status === "rejected") {
      sendAdvisorApprovalStatusEmail(advisor.email, advisor.fullName, status, rejectionReason)
        .catch(err => console.warn("Advisor approval email warning:", err.message));
    }

    const actionText = status === "approved" ? "approved" : status === "rejected" ? "rejected" : status;
    return ok(res, { advisor: updated }, `Advisor application successfully ${actionText}.`);
  } catch (err) {
    console.error("updateAdvisorApproval:", err);
    return fail(res, "Failed to update advisor approval status.", 500);
  }
};

// ── Content CRUD ──────────────────────────────────────────────────────────────
const createContent = async (req, res) => {
  try {
    const content = await Content.create(req.body, req.user.id);
    return ok(res, { content }, "Content created.", 201);
  } catch (err) {
    console.error("createContent:", err);
    return fail(res, "Failed to create content.", 500);
  }
};

const updateContent = async (req, res) => {
  try {
    const content = await Content.update(req.params.id, req.body);
    if (!content) return fail(res, "Content not found.", 404);
    return ok(res, { content }, "Content updated.");
  } catch (err) {
    console.error("updateContent:", err);
    return fail(res, "Failed to update content.", 500);
  }
};

const deleteContent = async (req, res) => {
  try {
    const deleted = await Content.remove(req.params.id);
    if (!deleted) return fail(res, "Content not found.", 404);
    return ok(res, {}, "Content deleted.");
  } catch (err) {
    console.error("deleteContent:", err);
    return fail(res, "Failed to delete content.", 500);
  }
};

const getAllContent = async (req, res) => {
  try {
    const { type, page = 1, limit: rawLimit = 50 } = req.query;
    const limit = Math.min(parseInt(rawLimit) || 50, 200);
    const content = await Content.findAll(type, { page: parseInt(page), limit });
    return ok(res, { content });
  } catch (err) {
    console.error("getAllContent:", err);
    return fail(res, "Failed to fetch content.", 500);
  }
};

const getPublicContent = async (req, res) => {
  try {
    const { type, page = 1, limit: rawLimit = 20 } = req.query;
    const limit = Math.min(parseInt(rawLimit) || 20, 100);
    const content = await Content.findPublic(type, { page: parseInt(page), limit });
    return ok(res, { content });
  } catch (err) {
    console.error("getPublicContent:", err);
    return fail(res, "Failed to fetch content.", 500);
  }
};

module.exports = {
  adminLogin, adminVerifyOTP, adminLogout, getAdminMe,
  getAllUsers, getUserById, getPlatformStats,
  getAllAdvisors, getAdvisorById, updateAdvisorApproval,
  createContent, updateContent, deleteContent, getAllContent, getPublicContent,
  ADMIN_COOKIE,
};