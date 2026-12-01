/** AI 随访 类型定义 */

export interface FormOption {
  value: string;
  label: string;
  keywords?: string[];
  score?: number;
  abnormal?: string;
  tip?: string;
  jump?: string;
  educationIds?: Array<string | number>;
}

export type ItemType = 'SINGLE' | 'MULTI' | 'NUMBER' | 'TEXT' | 'YESNO' | 'SCALE';

export interface FormItem {
  code: string;
  title: string;
  ask?: string;
  type: ItemType;
  varCode?: string;
  termCode?: string;
  unit?: string;
  required?: boolean;
  options?: FormOption[];
  min?: number;
  max?: number;
  abnormalLevel?: string;
  abnormalTip?: string;
  next?: string;
  scored?: boolean;
  dependsOn?: string;
  dependsValues?: string[];
}

export interface PlanNode {
  name: string;
  timepoint: string;
  offsetDays?: number;
  anchor?: string;
  offsetHours?: number;
  windowHours?: number;
  windowDays?: number;
  formId?: string | number;
  channel: string;
  message?: string;
  educationIds?: Array<string | number>;
}

export interface Answer {
  code: string;
  varCode?: string;
  value?: string;
  label?: string;
  values?: string[];
  number?: number;
  score?: number;
  raw?: string;
  confidence?: number;
  source?: string;
  abnormal?: string;
  tip?: string;
}

export interface Turn {
  role: 'AI' | 'PATIENT' | 'STAFF' | 'SYSTEM';
  text: string;
  time?: string;
  itemCode?: string;
}

export interface TurnResult {
  recordId: string;
  reply: string;
  state: string;
  hangup: boolean;
  transferToHuman: boolean;
  cursor?: string;
  captured: Answer[];
  alerts: string[];
  answers: Record<string, Answer>;
  trace: string[];
}

export interface PatientVO {
  id: string | number;
  patientNo?: string;
  patientName: string;
  gender?: string;
  birthDate?: string;
  age?: number;
  phone?: string;
  contactPhone?: string;
  orgName?: string;
  deptName?: string;
  diagCode?: string;
  diagName?: string;
  operationName?: string;
  surgeryType?: string;
  surgeryTime?: string;
  studyGroup?: string;
  appToken?: string;
  admissionDate?: string;
  dischargeDate?: string;
  doctorName?: string;
  source?: string;
  researchConsent?: string;
  consentFile?: string;
  optOut?: string;
  cohortTags?: string;
  status?: string;
  riskLevel?: string;
  remark?: string;
  createTime?: string;
}
export type PatientForm = Partial<PatientVO>;
export interface PatientQuery extends PageQuery {
  patientName?: string;
  patientNo?: string;
  orgName?: string;
  deptName?: string;
  diagCode?: string;
  status?: string;
  riskLevel?: string;
  researchConsent?: string;
  params?: any;
}

export interface FormVO {
  id: string | number;
  formName: string;
  formType: string;
  diagCodes?: string;
  openingText?: string;
  closingText?: string;
  items: string;
  scoreRules?: string;
  version?: number;
  status?: string;
  remark?: string;
  createTime?: string;
}
export type FormForm = Partial<FormVO>;
export interface FormQuery extends PageQuery {
  formName?: string;
  formType?: string;
  status?: string;
}

export interface PlanVO {
  id: string | number;
  planName: string;
  deptNames?: string;
  diagCodes?: string;
  autoEnroll?: string;
  nodes: string;
  status?: string;
  remark?: string;
}
export type PlanForm = Partial<PlanVO>;
export interface PlanQuery extends PageQuery {
  planName?: string;
  status?: string;
}

export interface TaskVO {
  id: string | number;
  patientId: string | number;
  patientName: string;
  orgName?: string;
  deptName?: string;
  diagName?: string;
  planId?: string | number;
  formId: string | number;
  nodeName?: string;
  timepoint?: string;
  channel: string;
  planTime: string;
  deadline?: string;
  status: string;
  attempts?: number;
  nextRetryTime?: string;
  completeTime?: string;
  riskLevel?: string;
  recordId?: string | number;
  accessToken?: string;
  remark?: string;
}
export type TaskForm = Partial<TaskVO>;
export interface TaskQuery extends PageQuery {
  patientId?: string | number;
  patientName?: string;
  orgName?: string;
  deptName?: string;
  status?: string;
  channel?: string;
  riskLevel?: string;
  timepoint?: string;
  params?: any;
}

export interface RecordVO {
  id: string | number;
  taskId?: string | number;
  patientId?: string | number;
  formId: string | number;
  formVersion?: number;
  channel: string;
  state: string;
  cursor?: string;
  transcript: string;
  answers: string;
  totalScore?: number;
  riskLevel?: string;
  sentiment?: string;
  summary?: string;
  startTime?: string;
  endTime?: string;
  audioUrl?: string;
  operatorName?: string;
}

export interface AlertVO {
  id: string | number;
  patientId?: string | number;
  patientName?: string;
  orgName?: string;
  deptName?: string;
  taskId?: string | number;
  recordId?: string | number;
  alertLevel: string;
  alertType: string;
  itemCode?: string;
  content?: string;
  evidence?: string;
  suggestion?: string;
  status: string;
  dueTime?: string;
  handlerName?: string;
  handleTime?: string;
  handleResult?: string;
  mergedCount?: number;
  createTime?: string;
}
export interface AlertQuery extends PageQuery {
  patientName?: string;
  orgName?: string;
  deptName?: string;
  alertLevel?: string;
  alertType?: string;
  status?: string;
}
