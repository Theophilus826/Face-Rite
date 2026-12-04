
export default function Users() {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Users Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage administrators, staff and registered users.
          </p>
        </div>

        <button className="rounded-xl bg-emerald-600 px-5 py-3 text-white">
          + Add User
        </button>
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <h2 className="mb-5 font-bold">Registered Users</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <td className="p-4 font-semibold">John Doe</td>
                <td className="p-4">john@example.com</td>
                <td className="p-4">Administrator</td>
                <td className="p-4 text-green-600">Active</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
