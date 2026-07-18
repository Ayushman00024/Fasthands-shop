// ── equivalent to: class UserModel ──
// In JS we use plain objects instead of classes
// but we keep the same fromMap / toMap pattern

// ── equivalent to: UserModel.fromMap(map, uid) ──
export function userFromMap(map, uid) {
  return {
    uid,
    name:              map.name              ?? "",
    email:             map.email             ?? "",
    phone:             map.phone             ?? "",
    street:            map.street            ?? "",
    city:              map.city              ?? "",
    state:             map.state             ?? "",
    pincode:           map.pincode           ?? "",
    isProfileComplete: map.isProfileComplete ?? false,
  };
}

// ── equivalent to: user.toMap() ──
export function userToMap(user) {
  return {
    name:              user.name,
    email:             user.email,
    phone:             user.phone,
    street:            user.street,
    city:              user.city,
    state:             user.state,
    pincode:           user.pincode,
    isProfileComplete: user.isProfileComplete,
  };
}