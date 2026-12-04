
export default function Payments() {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Payments Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track registration fees and team payments.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Total Revenue", "₦2,450,000"],
          ["Successful Payments", "85"],
          ["Pending Payments", "12"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <h2 className="mt-2 text-2xl font-bold">{value}</h2>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="mb-5 font-bold">Recent Transactions</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4">Reference</th>
                <th className="p-4">Team</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <td className="p-4">PAY-001</td>
                <td className="p-4">Sample FC</td>
                <td className="p-4 font-semibold">₦50,000</td>
                <td className="p-4 text-green-600">Successful</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
