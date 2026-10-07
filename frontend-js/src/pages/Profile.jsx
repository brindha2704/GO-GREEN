import React, { useEffect, useState } from "react";
import "./Profile.css";

const API_URL = "http://localhost:5000/api/users";

function Profile() {
  const [profile, setProfile] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API_URL}/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load profile"
        );
      }

      setProfile({
        name: data.user.name || "",
        phone: data.user.phone || "",
        email: data.user.email || "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setError("Please login first.");
      setLoading(false);
      return;
    }

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profile.name,
          email: profile.email,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update profile"
        );
      }

      setMessage("Profile updated successfully");
      setEditing(false);

      fetchProfile();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="profile-page">

      <div className="profile-container">

        <h1>My Profile</h1>

        {message && (
          <div className="success-message">
            {message}
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="profile-card">

          <div className="profile-avatar">
            {profile.name
              ? profile.name.charAt(0).toUpperCase()
              : "U"}
          </div>

          {!editing ? (
            <>
              <div className="profile-field">
                <label>Name</label>
                <p>{profile.name}</p>
              </div>

              <div className="profile-field">
                <label>Phone</label>
                <p>{profile.phone}</p>
              </div>

              <div className="profile-field">
                <label>Email</label>
                <p>{profile.email}</p>
              </div>

              <button
                className="profile-btn"
                onClick={() => setEditing(true)}
              >
                Edit Profile
              </button>
            </>
          ) : (
            <form onSubmit={handleUpdate}>

              <div className="profile-field">
                <label>Name</label>

                <input
                  type="text"
                  name="name"
                  value={profile.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="profile-field">
                <label>Phone</label>

                <input
                  type="text"
                  value={profile.phone}
                  disabled
                />
              </div>

              <div className="profile-field">
                <label>Email</label>

                <input
                  type="email"
                  name="email"
                  value={profile.email}
                  onChange={handleChange}
                />
              </div>

              <div className="profile-buttons">

                <button
                  type="submit"
                  className="profile-btn"
                >
                  Save Changes
                </button>

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setEditing(false);
                    fetchProfile();
                  }}
                >
                  Cancel
                </button>

              </div>

            </form>
          )}

        </div>

      </div>

    </div>
  );
}

export default Profile;