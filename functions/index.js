/**
 * @deprecated 2025-05-20
 * Cloud Functions replaced by Fcm_Call_Backend Express server.
 * Kept as rollback reference and debugging comparison. DO NOT deploy.
 *
 * The backend server now handles FCM delivery via:
 *   POST /api/calls/initiate  → incoming_call FCM
 *   POST /api/calls/end       → call_ended FCM
 *   POST /api/calls/reject    → call_rejected FCM
 *   POST /api/calls/accept    → call_accepted FCM
 */

// const functions = require("firebase-functions");
// const admin = require("firebase-admin");
// admin.initializeApp();
//
// exports.onCallCreated = functions.firestore
//   .document("calls/{callId}")
//   .onCreate(async (snapshot, context) => {
//     const callData = snapshot.data();
//     const { receiverId, callerId, callerName, meetingId, callType, token } = callData;
//
//     const userSnap = await admin.firestore().collection("users").doc(receiverId).get();
//     if (!userSnap.exists) {
//       console.log(`No user found for receiverId: ${receiverId}`);
//       return null;
//     }
//
//     const receiverData = userSnap.data();
//     const fcmToken = receiverData.fcmToken;
//     if (!fcmToken) {
//       console.log(`No FCM token found for user: ${receiverId}`);
//       return null;
//     }
//
//     const message = {
//       token: fcmToken,
//       android: {
//         priority: "high",
//       },
//       apns: {
//         payload: {
//           aps: {
//             contentAvailable: true,
//           },
//         },
//         headers: {
//           "apns-priority": "5",
//           "apns-push-type": "background",
//         },
//       },
//       data: {
//         type: "incoming_call",
//         uuid: snapshot.id,
//         meetingId: meetingId,
//         callType: callType || "video",
//         callerId: callerId,
//         callerName: callerName || "Unknown Caller",
//         token: token || "",
//       },
//     };
//
//     try {
//       await admin.messaging().send(message);
//       console.log(`Successfully sent incoming_call push to ${receiverId}`);
//     } catch (error) {
//       console.error(`Error sending incoming_call push:`, error);
//     }
//     return null;
//   });
//
// exports.onCallUpdated = functions.firestore
//   .document("calls/{callId}")
//   .onUpdate(async (change, context) => {
//     const beforeData = change.before.data();
//     const afterData = change.after.data();
//
//     if (beforeData.status !== "ended" && afterData.status === "ended") {
//       const { receiverId } = afterData;
//       const userSnap = await admin.firestore().collection("users").doc(receiverId).get();
//       if (!userSnap.exists) return null;
//
//       const fcmToken = userSnap.data().fcmToken;
//       if (!fcmToken) return null;
//
//       const message = {
//         token: fcmToken,
//         android: {
//           priority: "high",
//         },
//         apns: {
//           payload: {
//             aps: {
//               contentAvailable: true,
//             },
//           },
//           headers: {
//             "apns-priority": "5",
//             "apns-push-type": "background",
//           },
//         },
//         data: {
//           type: "cancel_call",
//           uuid: change.after.id,
//         },
//       };
//
//       try {
//         await admin.messaging().send(message);
//         console.log(`Successfully sent cancel_call push to ${receiverId}`);
//       } catch (error) {
//         console.error(`Error sending cancel_call push:`, error);
//       }
//     }
//     return null;
//   });
