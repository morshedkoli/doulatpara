import PersonForm from "@/components/admin/PersonForm";

export default function NewMemberPage() {
  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: "Georgia, serif", color: "hsl(20, 15%, 12%)" }}>
        Add Family Member
      </h1>
      <p className="text-sm mb-8" style={{ color: "hsl(20, 10%, 45%)" }}>
        Create a new person in the family tree.
      </p>
      <div className="rounded-xl p-6 shadow-sm" style={{ background: "white", border: "1px solid hsl(40, 12%, 85%)" }}>
        <PersonForm />
      </div>
    </div>
  );
}
