"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import Image from "next/image";
import Swal from "sweetalert2";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import HashloaderComponent from "@/components/Templates/hashloader";
import TutorialHelpButton from "@/components/TutorialHelpButton1";
import FselectMulti from "./Fselectmulti";
// remove: import Fselect from ".../Fselectuser";

type Opt = { value: string; label: string };
type Pair = { a: string; b: string };
type Band = {
    id: number;
    branches: string[];
    departments: string[];
    from: string | number;
    to: string | number;
    l1: Pair;
    l2: Pair;
    l3: Pair;
};

// Remove this line if cardClass is already defined/imported in your project
const cardClass =
    "rounded-[14px] border border-[#e3e8ef] bg-[#ffffff] shadow-[0_1px_2px_rgba(20,30,25,0.04),0_2px_8px_rgba(20,30,25,0.04)] dark:border-slate-700 dark:bg-primary dark:bg-opacity-10";

const emptyPair = (): Pair => ({ a: "", b: "" });
const newBand = (id: number): Band => ({
    id, branches: [], departments: [], from: 0, to: "",
    l1: emptyPair(), l2: emptyPair(), l3: emptyPair(),
});

/* ---------- Section (your component) ---------- */
const Section = ({
    step,
    title,
    right,
    children,
}: {
    step: number;
    title: string;
    right?: React.ReactNode;
    children: React.ReactNode;
}) => (
    <section className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[14px] border-b border-[#e3e8ef] bg-[#f8f9fc] px-6 py-4 dark:border-[#334155] dark:bg-[#1e293b]">
            <h3 className="flex items-center gap-3 text-[15px] font-bold text-[#171c2c] dark:text-white">
                <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#1f4e89] text-[12px] text-[#ffffff]">
                    {step}
                </span>
                {title}
            </h3>
            {right}
        </div>
        {children}
    </section>
);



/* ---------- One approval level box (A required for L1, B optional) ---------- */
const LEVELS = {
    l1: { title: "Level 1", cls: "bg-[#eef3fa] border-[#cfddf1] dark:bg-[#1e293b] dark:border-[#334155]", badge: "#1f4e89" },
    l2: { title: "Level 2", cls: "bg-[#effaf3] border-[#c9ead5] dark:bg-[#1e293b] dark:border-[#334155]", badge: "#16803c" },
    l3: { title: "Level 3", cls: "bg-[#fdf6e3] border-[#f0dfae] dark:bg-[#1e293b] dark:border-[#334155]", badge: "#b7791f" },
} as const;

const LevelBox = ({ k, value, onChange, employees, required }: {
    k: "l1" | "l2" | "l3"; value: Pair; onChange: (p: Pair) => void; employees: Opt[]; required?: boolean;
}) => {
    const c = LEVELS[k];
    return (
        <div
            className={`flex flex-col gap-3 rounded-[12px] border p-4 ${c.cls}`}
        >
            <div className="flex items-center justify-between">
                <span
                    className="rounded-full px-3 py-[2px] text-[11px] font-bold text-[#ffffff]"
                    style={{ backgroundColor: c.badge }}
                >
                    {c.title}
                </span>
                <span className="text-[11px] text-[#5b6475]">{required ? "Required" : "Optional"}</span>
            </div>

            <SelectSearch
                name={`${k}A`}
                title={`Approver A${required ? " *" : ""}`}
                selectedValue={value.a}
                options={employees.filter((e) => e.value !== value.b)}
                handleInputChange={(_n: string, v: string) => onChange({ a: v, b: v ? value.b : "" })}

            />

            {value.a ? (
                <SelectSearch
                    name={`${k}B`}
                    title="Approver B (optional)"
                    selectedValue={value.b}
                    options={employees.filter((e) => e.value !== value.a)}
                    handleInputChange={(_n: string, v: string) => onChange({ ...value, b: v })}

                />
            ) : (
                <p className="text-[11px] text-[#8a93a5]">Select Approver A to add an optional Approver B.</p>
            )}
        </div>
    );
};

/* ---------- Main ---------- */
const POApprovalMatrix = () => {
    const user = useCurrentUser();
    const { toast } = useToast();
    const [bands, setBands] = useState<Band[]>([newBand(1)]);
    const [departments, setDepartments] = useState<Opt[]>([]);
    const [branches, setBranches] = useState<Opt[]>([]);
    const [employees, setEmployees] = useState<Opt[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const headers = { compcode: user?.Comp_Code, name: user?.name };

    const load = async (module?: "PR") => {
        setIsLoading(true);
        try {
            const [m, g, e] = await Promise.all([
                axios.post(`${process.env.NEXT_PUBLIC_URL}/purchase/AssetRequestPoNumber`, { EmpCode: user?.EMPCODE }, { headers }),
                axios.post(`${process.env.NEXT_PUBLIC_URL}/purchase/GetPOApprovalMatrix`, { module }, { headers }),
                axios.post(`${process.env.NEXT_PUBLIC_URL}/employee/all`, {}, { headers }),
            ]);
            setDepartments(m.data.Department || []);
            setBranches(m.data.Branches || []);
            setEmployees(e.data?.data || []);
            const loadedDepts = m.data.Department || [];
            const loadedBranches = m.data.Branches || [];
            const normalizedBands = (g.data.bands || []).map((b: Band) => ({
                ...b,
                branches: loadedBranches.length && b.branches?.length >= loadedBranches.length ? ["__ALL__"] : b.branches,
                departments: loadedDepts.length && b.departments?.length >= loadedDepts.length ? ["__ALL__"] : b.departments,
            }));
            setBands(normalizedBands.length ? normalizedBands : [newBand(1)]);
            if (module === "PR")
                toast({
                    title: g.data.bands?.length ? "PR matrix loaded" : "No PR matrix data found",
                    description: g.data.bands?.length
                        ? "Review the bands and click Save Matrix to save them for Purchase Order."
                        : undefined,
                });
        } catch (err) {
            console.error(err);
            toast({ title: "Failed to load data", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const upd = (id: number, patch: Partial<Band>) =>
        setBands((p) => p.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    const addBand = () =>
        setBands((p) => [...p, newBand(Math.max(0, ...p.map((b) => b.id)) + 1)]);
    const removeBand = (id: number) =>
        setBands((p) => (p.length > 1 ? p.filter((b) => b.id !== id) : p));

    const copyFromPR = async () => {
        const r = await Swal.fire({
            icon: "question",
            title: "Copy PR approval matrix?",
            text: "The bands currently on screen will be replaced. Nothing changes in the database until you click Save Matrix.",
            showCancelButton: true,
            confirmButtonText: "YES",
            cancelButtonText: "NO",
        });
        if (r.isConfirmed) load("PR");
    };

    const save = async () => {

        console.log(bands, "bands")
        for (let i = 0; i < bands.length; i++) {
            const b = bands[i];
            if (!b.branches.length || !b.departments.length)
                return toast({ title: `Band ${i + 1}: Please select Branch and Department`, variant: "destructive" });
            if (!b.l1.a)
                return toast({ title: `Band ${i + 1}: Please select L1 Approver A`, variant: "destructive" });
        }
        setIsLoading(true);
        try {
            const payloadBands = bands.map((b) => ({
                ...b,
                branches: b.branches.includes("__ALL__") ? branches.map((o) => String(o.value)) : b.branches,
                departments: b.departments.includes("__ALL__") ? departments.map((o) => String(o.value)) : b.departments,
            }));
            const res = await axios.post(
                `${process.env.NEXT_PUBLIC_URL}/purchase/SavePOApprovalMatrix`,
                { bands: payloadBands, EmpCode: user?.EMPCODE },
                { headers }
            );
            toast({ title: res.data.Message });
            load();
        } catch (err: any) {
            toast({ title: err?.response?.data?.Message || "Failed to save", variant: "destructive" });
            setIsLoading(false);
        }
    };

    const rangeText = (b: Band) =>
        `₹ ${Number(b.from) || 0} – ${b.to === "" || b.to == null ? "No limit" : `₹ ${b.to}`}`;

    // handleChangeData can return an array of values OR an array of {value,label} objects
    // FselectMulti gives an array of values; this also handles {value,label} objects and "1,2,3" strings
    const toVals = (arr: any): string[] => [
        ...new Set(
            (Array.isArray(arr) ? arr : String(arr ?? "").split(","))
                .flatMap((x: any) => String(x && typeof x === "object" ? x.value : x).split(","))
                .map((s) => s.trim())
                .filter(Boolean)
        ),
    ];
    return (
        <div>
            {/* Page header */}
            <div className="col-span-12 mt-1 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <Image src="/preSalesIcon/Accounts_approval.svg" alt="Autovyn" width={40} height={40} />
                    <div className="flex flex-col">
                        <h1 className="text-lg font-bold uppercase text-header dark:text-white sm:text-xl lg:text-2xl">
                            PO Approval Matrix
                        </h1>
                        <h2 className="text-sm font-semibold text-[#757575] dark:text-white sm:text-base lg:text-lg">
                            Value bands and approvers (L1 → L2 → L3). In each level, either Approver A or B can approve.
                        </h2>
                    </div>
                </div>
                <div className="flex w-full flex-wrap gap-2 md:w-auto md:gap-3">
                    <TutorialHelpButton moduleKey={"PURCHASE"} userId={user?.id} />
                    {/* <Button variant={"update"} onClick={copyFromPR} className="flex-1 px-0 sm:flex-none sm:px-6">
            Copy from PR
          </Button> */}
                    <Button variant={"update"} onClick={addBand} className="flex-1 px-0 sm:flex-none sm:px-6">
                        + Add Band
                    </Button>
                    <Button variant={"save"} onClick={save} className="flex-1 px-0 sm:flex-none sm:px-6">
                        Save Matrix
                    </Button>
                    <Button variant={"print"} onClick={() => load()} className="flex-1 px-0 sm:flex-none sm:px-8">
                        Cancel
                    </Button>
               
                    <Button variant={"print"} onClick={() => window.history.back()} className="flex-1 px-0 sm:flex-none sm:px-6">
                        Back
                    </Button>
                </div>
            </div>

            {/* One Section per band */}
            <div className="mt-4 flex flex-col gap-5">
                {bands.map((b, i) => (
                    <Section
                        key={b.id}
                        step={i + 1}
                        title={`Band ${i + 1}`}
                        right={
                            <div className="flex items-center gap-3">
                                <span className="rounded-full border border-[#cfddf1] bg-[#eef3fa] px-3 py-1 text-[12px] font-semibold text-[#1f4e89] dark:border-slate-600 dark:bg-slate-800 dark:text-blue-300">
                                    {rangeText(b)}
                                </span>
                                <Button
                                    variant={"print"}
                                    onClick={() => removeBand(b.id)}
                                    disabled={bands.length === 1}
                                    className="h-8 px-5"
                                >
                                    Remove
                                </Button>
                            </div>
                        }
                    >
                        {/* Applies to + value range */}
                        <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-6 md:grid-cols-2 lg:grid-cols-4">

                            <FselectMulti
                                name="branches"
                                title="Branch *"
                                option={branches.length ? [{ value: "__ALL__", label: "All Branches" }, ...branches] : branches}
                                initialValue={b.branches}
                                handleInputChange={(_n: string, v: any) => {
                                    const vals = toVals(v);
                                    upd(b.id, { branches: vals.includes("__ALL__") ? ["__ALL__"] : vals });
                                }}
                                isMulti={true}
                            />
                            <FselectMulti
                                name="departments"
                                title="Department *"
                                option={departments.length ? [{ value: "__ALL__", label: "All Departments" }, ...departments] : departments}
                                initialValue={b.departments}
                                handleInputChange={(_n: string, v: any) => {
                                    const vals = toVals(v);
                                    upd(b.id, { departments: vals.includes("__ALL__") ? ["__ALL__"] : vals });
                                }}
                                isMulti={true}
                            />

                            <Ainput
                                title="Value From (₹)"
                                type="number"
                                name="from"
                                value={b.from}
                                handleInputChange={(_n: string, v: string) => upd(b.id, { from: v })}
                            />
                            <Ainput
                                title="Value To (₹) - empty = no limit"
                                type="number"
                                name="to"
                                value={b.to}
                                handleInputChange={(_n: string, v: string) => upd(b.id, { to: v })}
                            />
                        </div>

                        {/* Approval levels */}
                        <div className="grid grid-cols-1 gap-5 border-t border-[#e3e8ef] p-6 lg:grid-cols-3">
                            <LevelBox k="l1" required employees={employees} value={b.l1} onChange={(p) => upd(b.id, { l1: p })} />
                            <LevelBox k="l2" employees={employees} value={b.l2} onChange={(p) => upd(b.id, { l2: p })} />
                            <LevelBox k="l3" employees={employees} value={b.l3} onChange={(p) => upd(b.id, { l3: p })} />
                        </div>
                    </Section>
                ))}
            </div>

            {/* Bottom actions */}
            <div className="mt-5 flex justify-end gap-3">
                <Button variant={"update"} onClick={addBand} className="px-6">+ Add Band</Button>
                <Button variant={"save"} onClick={save} className="px-6">Save Matrix</Button>
            </div>

            <HashloaderComponent isLoading={isLoading} />
        </div>
    );
};

export default POApprovalMatrix;