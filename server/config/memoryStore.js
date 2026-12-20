const mongoose = require("mongoose");

// Bộ lưu trữ In-Memory tương thích Mongoose (tự kích hoạt khi chạy trên Vercel chưa gắn MONGO_URI hoặc máy cục bộ chưa bật MongoDB)
const MODEL_REFS = {
  Course: { category_id: "Category" },
  Enrollment: { student_id: "Student", course_id: "Course" },
  TuitionPayment: { enrollment_id: "Enrollment", collected_by: "User" },
  TeachingSchedule: {
    instructor_id: "User",
    student_id: "Student",
    course_id: "Course",
    vehicle_id: "Vehicle",
  },
  TrainingLog: { student_id: "Student", schedule_id: "TeachingSchedule" },
  ExamSchedule: { course_id: "Course" },
  Review: { student_id: "Student", course_id: "Course" },
  AuditRecord: { enrollment_id: "Enrollment", auditor_id: "User" },
  MaintenanceExpense: { vehicle_id: "Vehicle", created_by: "User" },
  TeacherPayroll: { instructor_id: "User", paid_by: "User" },
};

const MODEL_DEFAULTS = {
  Category: () => ({ description: "" }),
  Course: () => ({
    description: "",
    max_students: 30,
    enrolled_count: 0,
    status: "open",
    avg_rating: 0,
    review_count: 0,
  }),
  Student: () => ({
    email: "",
    id_card_no: "",
    address: "",
    avatar: "",
    password: "",
    auth_provider: "local",
    provider_id: "",
  }),
  User: () => ({ phone: "", role: "instructor", status: "active" }),
  Vehicle: () => ({ license_type: "B1", status: "available", note: "" }),
  Enrollment: () => ({
    paid_amount: 0,
    payment_method: "cash",
    status: "pending",
    result: "in_progress",
    enrolled_date: new Date(),
    reconcile_note: "",
    reconciled_at: null,
  }),
  TuitionPayment: () => ({
    payment_method: "cash",
    paid_date: new Date(),
    collected_by: null,
    note: "",
  }),
  TeachingSchedule: () => ({ status: "scheduled", note: "" }),
  TrainingLog: () => ({ note: "" }),
  ExamSchedule: () => ({ location: "" }),
  Review: () => ({ comment: "" }),
  AuditRecord: () => ({
    note: "",
    snapshot: { total_fee: 0, paid_amount: 0, payments_sum: 0 },
  }),
  MaintenanceExpense: () => ({
    vehicle_id: null,
    category: "maintenance",
    quantity: 1,
    unit: "gói",
    vendor: "",
    invoice_no: "",
    payment_method: "bank_transfer",
    expense_date: new Date(),
    created_by: null,
    note: "",
  }),
  TeacherPayroll: () => ({
    teaching_hours: 0,
    hourly_rate: 150000,
    base_salary: 7000000,
    allowance: 0,
    deduction: 0,
    status: "pending",
    payment_method: "bank_transfer",
    paid_date: null,
    paid_by: null,
    note: "",
  }),
  Contact: () => ({ message: "", status: "new", note: "" }),
};

const MODEL_VIRTUALS = {
  Course(obj) {
    obj.available_slots = Math.max(0, (obj.max_students || 0) - (obj.enrolled_count || 0));
  },
  Enrollment(obj) {
    obj.debt = obj.status === "cancelled" ? 0 : Math.max(0, (obj.total_fee || 0) - (obj.paid_amount || 0));
  },
};

const stores = new Map(); // modelName -> Map<string, rawObject>

function getStore(modelName) {
  if (!stores.has(modelName)) stores.set(modelName, new Map());
  return stores.get(modelName);
}

function isObjectIdLike(v) {
  return v && (v instanceof mongoose.Types.ObjectId || v._bsontype === "ObjectId");
}

function normVal(v) {
  if (isObjectIdLike(v)) return String(v);
  if (v instanceof Date) return v.getTime();
  if (v && typeof v === "object" && v._id && Object.keys(v).length > 1) return String(v._id);
  return v;
}

function cloneRaw(raw) {
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v instanceof Date) out[k] = new Date(v.getTime());
    else if (isObjectIdLike(v)) out[k] = new mongoose.Types.ObjectId(String(v));
    else if (Array.isArray(v)) out[k] = v.map((x) => (x && typeof x === "object" ? { ...x } : x));
    else if (v && typeof v === "object") out[k] = { ...v };
    else out[k] = v;
  }
  return out;
}

function makeDoc(modelName, raw) {
  const doc = cloneRaw(raw);
  if (MODEL_VIRTUALS[modelName]) {
    MODEL_VIRTUALS[modelName](doc);
  }
  Object.defineProperty(doc, "save", {
    enumerable: false,
    value: async function () {
      this.updatedAt = new Date();
      const clean = {};
      for (const [k, v] of Object.entries(this)) {
        if (k === "available_slots" || k === "debt") continue;
        // Nếu trường ref đã được populate thành object, lưu lại _id gốc
        if (
          MODEL_REFS[modelName] &&
          MODEL_REFS[modelName][k] &&
          v &&
          typeof v === "object" &&
          !isObjectIdLike(v) &&
          v._id
        ) {
          clean[k] = v._id;
        } else {
          clean[k] = v;
        }
      }
      getStore(modelName).set(String(this._id), cloneRaw(clean));
      if (MODEL_VIRTUALS[modelName]) MODEL_VIRTUALS[modelName](this);
      return this;
    },
  });
  Object.defineProperty(doc, "toObject", {
    enumerable: false,
    value: function () {
      const plain = {};
      for (const [k, v] of Object.entries(this)) {
        plain[k] = v && typeof v.toObject === "function" ? v.toObject() : v;
      }
      if (MODEL_VIRTUALS[modelName]) MODEL_VIRTUALS[modelName](plain);
      return plain;
    },
  });
  Object.defineProperty(doc, "toJSON", {
    enumerable: false,
    value: function () {
      return this.toObject();
    },
  });
  return doc;
}

function evalExpr(doc, expr) {
  if (expr.$lt) {
    const [a, b] = expr.$lt.map((x) => (typeof x === "string" && x.startsWith("$") ? doc[x.slice(1)] : x));
    return a < b;
  }
  return true;
}

function matchCondition(docVal, cond) {
  if (cond && typeof cond === "object" && !isObjectIdLike(cond) && !(cond instanceof Date) && !(cond instanceof RegExp)) {
    if ("$regex" in cond) {
      const re = new RegExp(cond.$regex, cond.$options || "");
      return re.test(String(docVal || ""));
    }
    for (const [op, target] of Object.entries(cond)) {
      if (op === "$ne") {
        if (String(normVal(docVal)) === String(normVal(target))) return false;
      } else if (op === "$in") {
        const set = (target || []).map((x) => String(normVal(x)));
        if (!set.includes(String(normVal(docVal)))) return false;
      } else if (op === "$gt") {
        if (!(normVal(docVal) > normVal(target))) return false;
      } else if (op === "$gte") {
        if (!(normVal(docVal) >= normVal(target))) return false;
      } else if (op === "$lt") {
        if (!(normVal(docVal) < normVal(target))) return false;
      } else if (op === "$lte") {
        if (!(normVal(docVal) <= normVal(target))) return false;
      }
    }
    return true;
  }
  if (isObjectIdLike(docVal) || isObjectIdLike(cond)) {
    if (docVal == null || cond == null) return docVal == cond;
    return String(normVal(docVal)) === String(normVal(cond));
  }
  return normVal(docVal) === normVal(cond);
}

function matchFilter(doc, filter = {}) {
  if (!filter || !Object.keys(filter).length) return true;
  for (const [key, cond] of Object.entries(filter)) {
    if (key === "$or") {
      if (!cond.some((sub) => matchFilter(doc, sub))) return false;
    } else if (key === "$expr") {
      if (!evalExpr(doc, cond)) return false;
    } else {
      if (!matchCondition(doc[key], cond)) return false;
    }
  }
  return true;
}

function applySelect(doc, selectStr) {
  if (!selectStr) return doc;
  const tokens = String(selectStr).trim().split(/\s+/).filter(Boolean);
  const excludes = tokens.filter((t) => t.startsWith("-")).map((t) => t.slice(1));
  const includes = tokens.filter((t) => !t.startsWith("-") && !t.startsWith("+"));

  if (excludes.length) {
    for (const f of excludes) delete doc[f];
    return doc;
  }
  if (includes.length) {
    const keep = new Set(["_id", ...includes]);
    for (const k of Object.keys(doc)) {
      if (!keep.has(k)) delete doc[k];
    }
  }
  return doc;
}

function applyPopulateOnDoc(modelName, doc, popSpec) {
  if (!doc || !popSpec) return;
  const spec = typeof popSpec === "string" ? { path: popSpec } : popSpec;
  const refModel = MODEL_REFS[modelName] && MODEL_REFS[modelName][spec.path];
  if (!refModel) return;
  const refId = doc[spec.path];
  if (!refId) {
    doc[spec.path] = null;
    return;
  }
  const rawTarget = getStore(refModel).get(String(normVal(refId)));
  if (!rawTarget) {
    doc[spec.path] = null;
    return;
  }
  let popDoc = makeDoc(refModel, rawTarget);
  if (spec.select) applySelect(popDoc, spec.select);
  if (spec.populate) {
    const nested = Array.isArray(spec.populate) ? spec.populate : [spec.populate];
    for (const n of nested) applyPopulateOnDoc(refModel, popDoc, n);
  }
  doc[spec.path] = popDoc;
}

function getByPath(obj, dotted) {
  return dotted.split(".").reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
}

class MemoryQuery {
  constructor(modelName, execFn, isSingle = false) {
    this.modelName = modelName;
    this.execFn = execFn;
    this.isSingle = isSingle;
    this._populates = [];
    this._select = null;
    this._sort = null;
    this._limit = null;
  }

  populate(pathOrObj, select) {
    if (typeof pathOrObj === "string") {
      this._populates.push({ path: pathOrObj, select });
    } else if (pathOrObj) {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  select(sel) {
    this._select = sel;
    return this;
  }

  sort(sortSpec) {
    this._sort = sortSpec;
    return this;
  }

  limit(n) {
    this._limit = Number(n);
    return this;
  }

  async exec() {
    let result = await this.execFn();
    if (this.isSingle) {
      if (!result) return null;
      const doc = makeDoc(this.modelName, result);
      for (const p of this._populates) applyPopulateOnDoc(this.modelName, doc, p);
      if (this._select) applySelect(doc, this._select);
      return doc;
    }

    let docs = result.map((r) => makeDoc(this.modelName, r));
    if (this._sort) {
      const entries = Object.entries(this._sort);
      docs.sort((a, b) => {
        for (const [field, dir] of entries) {
          const av = normVal(getByPath(a, field));
          const bv = normVal(getByPath(b, field));
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
        }
        return 0;
      });
    }
    if (this._limit != null) docs = docs.slice(0, this._limit);
    for (const d of docs) {
      for (const p of this._populates) applyPopulateOnDoc(this.modelName, d, p);
      if (this._select) applySelect(d, this._select);
    }
    return docs;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

function applyUpdate(raw, update = {}) {
  const hasOps = Object.keys(update).some((k) => k.startsWith("$"));
  if (!hasOps) {
    for (const [k, v] of Object.entries(update)) {
      if (v !== undefined) raw[k] = v;
    }
  } else {
    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) raw[k] = v;
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) raw[k] = (Number(raw[k]) || 0) + Number(v);
    }
  }
  raw.updatedAt = new Date();
}

function normalizeDates(raw) {
  for (const f of ["date", "start_date", "enrolled_date", "paid_date", "exam_date", "reconciled_at", "expense_date"]) {
    if (raw[f] && typeof raw[f] === "string") {
      const parsed = new Date(raw[f]);
      if (!Number.isNaN(parsed.getTime())) raw[f] = parsed;
    }
  }
}

function normalizeObjectIds(modelName, raw) {
  const refs = MODEL_REFS[modelName] || {};
  for (const field of Object.keys(refs)) {
    if (raw[field] && typeof raw[field] === "string" && mongoose.Types.ObjectId.isValid(raw[field])) {
      raw[field] = new mongoose.Types.ObjectId(raw[field]);
    }
  }
}

function validateIdOrCastError(id) {
  if (id != null && !mongoose.Types.ObjectId.isValid(String(id))) {
    const err = new Error(`Cast to ObjectId failed for value "${id}"`);
    err.name = "CastError";
    throw err;
  }
}

function patchModelWithMemory(Model) {
  const modelName = Model.modelName;
  const store = getStore(modelName);

  Model.find = function (filter = {}) {
    return new MemoryQuery(
      modelName,
      async () => [...store.values()].filter((r) => matchFilter(r, filter)),
      false
    );
  };

  Model.findOne = function (filter = {}) {
    if (filter._id && typeof filter._id === "string") validateIdOrCastError(filter._id);
    return new MemoryQuery(
      modelName,
      async () => [...store.values()].find((r) => matchFilter(r, filter)) || null,
      true
    );
  };

  Model.findById = function (id) {
    return new MemoryQuery(
      modelName,
      async () => {
        validateIdOrCastError(id);
        return store.get(String(id)) || null;
      },
      true
    );
  };

  Model.create = async function (payload) {
    const isArr = Array.isArray(payload);
    const list = isArr ? payload : [payload];
    const created = list.map((item) => {
      const now = new Date();
      const defaults = MODEL_DEFAULTS[modelName] ? MODEL_DEFAULTS[modelName]() : {};
      const raw = {
        ...defaults,
        ...item,
        _id: item._id ? new mongoose.Types.ObjectId(String(item._id)) : new mongoose.Types.ObjectId(),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now,
      };
      normalizeDates(raw);
      normalizeObjectIds(modelName, raw);
      store.set(String(raw._id), cloneRaw(raw));
      return makeDoc(modelName, raw);
    });
    return isArr ? created : created[0];
  };

  Model.findByIdAndUpdate = function (id, update, opts = {}) {
    return new MemoryQuery(
      modelName,
      async () => {
        validateIdOrCastError(id);
        const raw = store.get(String(id));
        if (!raw) return null;
        const copy = cloneRaw(raw);
        applyUpdate(copy, update);
        normalizeDates(copy);
        normalizeObjectIds(modelName, copy);
        store.set(String(id), copy);
        return opts.new ? copy : raw;
      },
      true
    );
  };

  Model.findOneAndUpdate = function (filter, update, opts = {}) {
    return new MemoryQuery(
      modelName,
      async () => {
        const raw = [...store.values()].find((r) => matchFilter(r, filter));
        if (!raw) return null;
        const copy = cloneRaw(raw);
        applyUpdate(copy, update);
        normalizeDates(copy);
        normalizeObjectIds(modelName, copy);
        store.set(String(copy._id), copy);
        return opts.new ? copy : raw;
      },
      true
    );
  };

  Model.findByIdAndDelete = async function (id) {
    validateIdOrCastError(id);
    const raw = store.get(String(id));
    if (!raw) return null;
    store.delete(String(id));
    return makeDoc(modelName, raw);
  };

  Model.updateOne = async function (filter, update) {
    const raw = [...store.values()].find((r) => matchFilter(r, filter));
    if (!raw) return { matchedCount: 0, modifiedCount: 0 };
    const copy = cloneRaw(raw);
    applyUpdate(copy, update);
    store.set(String(copy._id), copy);
    return { matchedCount: 1, modifiedCount: 1 };
  };

  Model.updateMany = async function (filter, update) {
    let count = 0;
    for (const [k, raw] of store.entries()) {
      if (matchFilter(raw, filter)) {
        const copy = cloneRaw(raw);
        applyUpdate(copy, update);
        store.set(k, copy);
        count++;
      }
    }
    return { matchedCount: count, modifiedCount: count };
  };

  Model.deleteMany = async function (filter = {}) {
    if (!Object.keys(filter).length) {
      const size = store.size;
      store.clear();
      return { deletedCount: size };
    }
    let count = 0;
    for (const [k, raw] of store.entries()) {
      if (matchFilter(raw, filter)) {
        store.delete(k);
        count++;
      }
    }
    return { deletedCount: count };
  };

  Model.countDocuments = async function (filter = {}) {
    return [...store.values()].filter((r) => matchFilter(r, filter)).length;
  };

  Model.exists = async function (filter = {}) {
    const found = [...store.values()].find((r) => matchFilter(r, filter));
    return found ? { _id: found._id } : null;
  };

  Model.aggregate = async function (pipeline = []) {
    let rows = [...store.values()].map((r) => cloneRaw(r));
    for (const stage of pipeline) {
      if (stage.$match) {
        rows = rows.filter((r) => matchFilter(r, stage.$match));
      } else if (stage.$group) {
        const spec = stage.$group;
        const groups = new Map();
        for (const r of rows) {
          let keyVal;
          let mapKey;
          if (spec._id === null) {
            keyVal = null;
            mapKey = "__null__";
          } else if (typeof spec._id === "string" && spec._id.startsWith("$")) {
            keyVal = r[spec._id.slice(1)];
            mapKey = String(normVal(keyVal));
          } else if (spec._id && typeof spec._id === "object") {
            keyVal = {};
            for (const [gk, expr] of Object.entries(spec._id)) {
              if (expr.$year) {
                const d = new Date(r[expr.$year.slice(1)]);
                keyVal[gk] = d.getUTCFullYear();
              } else if (expr.$month) {
                const d = new Date(r[expr.$month.slice(1)]);
                keyVal[gk] = d.getUTCMonth() + 1;
              }
            }
            mapKey = JSON.stringify(keyVal);
          }
          if (!groups.has(mapKey)) {
            groups.set(mapKey, { _id: keyVal, __items: [] });
          }
          groups.get(mapKey).__items.push(r);
        }

        rows = [...groups.values()].map((g) => {
          const out = { _id: g._id };
          for (const [field, acc] of Object.entries(spec)) {
            if (field === "_id") continue;
            if (acc.$sum !== undefined) {
              if (acc.$sum === 1) out[field] = g.__items.length;
              else if (typeof acc.$sum === "string" && acc.$sum.startsWith("$")) {
                const f = acc.$sum.slice(1);
                out[field] = g.__items.reduce((s, it) => s + (Number(it[f]) || 0), 0);
              }
            } else if (acc.$avg !== undefined) {
              const f = acc.$avg.slice(1);
              const total = g.__items.reduce((s, it) => s + (Number(it[f]) || 0), 0);
              out[field] = g.__items.length ? total / g.__items.length : 0;
            }
          }
          return out;
        });
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        rows.sort((a, b) => {
          for (const [field, dir] of entries) {
            const av = getByPath(a, field);
            const bv = getByPath(b, field);
            if (av < bv) return -1 * dir;
            if (av > bv) return 1 * dir;
          }
          return 0;
        });
      } else if (stage.$limit) {
        rows = rows.slice(0, Number(stage.$limit));
      }
    }
    return rows;
  };
}

function activateMemoryModels(models) {
  for (const m of models) {
    patchModelWithMemory(m);
  }
}

module.exports = { activateMemoryModels };
