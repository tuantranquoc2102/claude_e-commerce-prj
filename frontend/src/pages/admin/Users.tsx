import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/api/orders";

export default function AdminUsers() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: adminApi.users,
  });

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        Users
      </h1>
      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-navy-700">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">#</th>
                <th className="text-left px-4 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">Email</th>
                <th className="text-left px-4 py-3 font-semibold">Role</th>
                <th className="text-left px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-silver-200">
                  <td className="px-4 py-3 text-navy-900 font-medium">{u.id}</td>
                  <td className="px-4 py-3">{u.full_name}</td>
                  <td className="px-4 py-3 text-navy-700">{u.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`chip ${
                        u.is_admin
                          ? "bg-navy-900 text-white"
                          : "bg-silver-200 text-navy-700"
                      }`}
                    >
                      {u.is_admin ? "admin" : "customer"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-silver-500">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
