import { db } from "@/lib/firebase";
import { doc, updateDoc, Timestamp } from "firebase/firestore";

export async function markAsSold(itemId) {
  await updateDoc(doc(db, "items", itemId), {
    isSold: true, isReserved: false,
    status: "sold", soldAt: Timestamp.now(),
  });
}

export async function markAsReserved(itemId, buyerUid) {
  await updateDoc(doc(db, "items", itemId), {
    isReserved: true, status: "reserved",
    reservedBy: buyerUid, reservedAt: Timestamp.now(),
  });
}