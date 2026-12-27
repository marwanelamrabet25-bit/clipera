
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "activity_logs": {
                  Row: {
                    "actor_id": string | null,"contact_id": string | null,"details": NonNullable<Json>,"id": string,"kind": string,"mandate_id": string | null,"occurred_at": string,"organization_id": string,"property_id": string | null,"summary": string,"transaction_id": string | null,"visit_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"contact_id"?: string | null,"details"?: NonNullable<Json>,"id"?: string,"kind": string,"mandate_id"?: string | null,"occurred_at"?: string,"organization_id": string,"property_id"?: string | null,"summary": string,"transaction_id"?: string | null,"visit_id"?: string | null
                  }
                  Update: {
                    "actor_id"?: string | null,"contact_id"?: string | null,"details"?: NonNullable<Json>,"id"?: string,"kind"?: string,"mandate_id"?: string | null,"occurred_at"?: string,"organization_id"?: string,"property_id"?: string | null,"summary"?: string,"transaction_id"?: string | null,"visit_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_mandate_id_fkey"
      columns: ["mandate_id"]
isOneToOne: false
      referencedRelation: "mandates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_property_id_fkey"
      columns: ["property_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_transaction_id_fkey"
      columns: ["transaction_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_logs_visit_id_fkey"
      columns: ["visit_id"]
isOneToOne: false
      referencedRelation: "visits"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_action_proposals": {
                  Row: {
                    "action": string,"conversation_id": string,"created_at": string,"decided_at": string | null,"error": string | null,"id": string,"message_id": string | null,"organization_id": string,"payload": NonNullable<Json>,"result": Json | null,"status": string,"summary": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"conversation_id": string,"created_at"?: string,"decided_at"?: string | null,"error"?: string | null,"id"?: string,"message_id"?: string | null,"organization_id": string,"payload": NonNullable<Json>,"result"?: Json | null,"status"?: string,"summary": string,"user_id"?: string
                  }
                  Update: {
                    "action"?: string,"conversation_id"?: string,"created_at"?: string,"decided_at"?: string | null,"error"?: string | null,"id"?: string,"message_id"?: string | null,"organization_id"?: string,"payload"?: NonNullable<Json>,"result"?: Json | null,"status"?: string,"summary"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_action_proposals_conversation_id_organization_id_fkey"
      columns: ["conversation_id","organization_id"]
isOneToOne: false
      referencedRelation: "ai_conversations"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "ai_action_proposals_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "ai_messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_action_proposals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_conversations": {
                  Row: {
                    "created_at": string,"id": string,"organization_id": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"organization_id": string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"organization_id"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_conversations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_conversations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_messages": {
                  Row: {
                    "cards": NonNullable<Json>,"content": string,"context": NonNullable<Json>,"conversation_id": string,"created_at": string,"id": string,"input_mode": string,"organization_id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cards"?: NonNullable<Json>,"content"?: string,"context"?: NonNullable<Json>,"conversation_id": string,"created_at"?: string,"id"?: string,"input_mode"?: string,"organization_id": string,"role": string
                  }
                  Update: {
                    "cards"?: NonNullable<Json>,"content"?: string,"context"?: NonNullable<Json>,"conversation_id"?: string,"created_at"?: string,"id"?: string,"input_mode"?: string,"organization_id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_messages_conversation_id_organization_id_fkey"
      columns: ["conversation_id","organization_id"]
isOneToOne: false
      referencedRelation: "ai_conversations"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"alert_dismissals": {
                  Row: {
                    "alert_key": string,"organization_id": string,"until": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_key": string,"organization_id": string,"until": string,"user_id"?: string
                  }
                  Update: {
                    "alert_key"?: string,"organization_id"?: string,"until"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "alert_dismissals_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "alert_dismissals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "assigned_to": string | null,"contact_id": string | null,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"location": string | null,"notes": string | null,"organization_id": string,"property_id": string | null,"reminder_minutes": number | null,"starts_at": string,"status": string,"title": string,"transaction_id": string | null,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"location"?: string | null,"notes"?: string | null,"organization_id": string,"property_id"?: string | null,"reminder_minutes"?: number | null,"starts_at": string,"status"?: string,"title": string,"transaction_id"?: string | null,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"location"?: string | null,"notes"?: string | null,"organization_id"?: string,"property_id"?: string | null,"reminder_minutes"?: number | null,"starts_at"?: string,"status"?: string,"title"?: string,"transaction_id"?: string | null,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "appointments_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "appointments_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "appointments_transaction_id_organization_id_fkey"
      columns: ["transaction_id","organization_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"entity_id": string | null,"entity_type": string | null,"id": number,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never,"organization_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: never,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"automation_rules": {
                  Row: {
                    "enabled": boolean,"organization_id": string,"priority": number,"rule": string,"threshold": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"organization_id": string,"priority"?: number,"rule": string,"threshold"?: number,"updated_at"?: string
                  }
                  Update: {
                    "enabled"?: boolean,"organization_id"?: string,"priority"?: number,"rule"?: string,"threshold"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "automation_rules_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"buyer_criteria": {
                  Row: {
                    "bedrooms_min": number | null,"budget_max": number | null,"budget_min": number | null,"cities": (string)[],"contact_id": string,"is_active": boolean,"land_min": number | null,"must_have": (string)[],"nice_to_have": (string)[],"notes": string | null,"organization_id": string,"property_types": (string)[],"rooms_min": number | null,"surface_min": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bedrooms_min"?: number | null,"budget_max"?: number | null,"budget_min"?: number | null,"cities"?: (string)[],"contact_id": string,"is_active"?: boolean,"land_min"?: number | null,"must_have"?: (string)[],"nice_to_have"?: (string)[],"notes"?: string | null,"organization_id": string,"property_types"?: (string)[],"rooms_min"?: number | null,"surface_min"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "bedrooms_min"?: number | null,"budget_max"?: number | null,"budget_min"?: number | null,"cities"?: (string)[],"contact_id"?: string,"is_active"?: boolean,"land_min"?: number | null,"must_have"?: (string)[],"nice_to_have"?: (string)[],"notes"?: string | null,"organization_id"?: string,"property_types"?: (string)[],"rooms_min"?: number | null,"surface_min"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "buyer_criteria_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: true
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"communications": {
                  Row: {
                    "body": string | null,"channel": string,"contact_id": string,"created_at": string,"created_by": string | null,"direction": string,"id": string,"occurred_at": string,"organization_id": string,"property_id": string | null,"subject": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"channel": string,"contact_id": string,"created_at"?: string,"created_by"?: string | null,"direction"?: string,"id"?: string,"occurred_at"?: string,"organization_id": string,"property_id"?: string | null,"subject"?: string | null
                  }
                  Update: {
                    "body"?: string | null,"channel"?: string,"contact_id"?: string,"created_at"?: string,"created_by"?: string | null,"direction"?: string,"id"?: string,"occurred_at"?: string,"organization_id"?: string,"property_id"?: string | null,"subject"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "communications_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "communications_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"contact_roles": {
                  Row: {
                    "contact_id": string,"organization_id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_id": string,"organization_id": string,"role": string
                  }
                  Update: {
                    "contact_id"?: string,"organization_id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_roles_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"contacts": {
                  Row: {
                    "address": string | null,"anonymized_at": string | null,"archived_at": string | null,"assigned_to": string | null,"city": string | null,"civility": string | null,"company": string | null,"contact_preference": string | null,"created_at": string,"created_by": string | null,"display_name": string | null,"email": string | null,"first_name": string,"id": string,"last_contact_at": string | null,"last_name": string,"notes": string | null,"organization_id": string,"phone": string | null,"phone_alt": string | null,"phone_digits": string | null,"postal_code": string | null,"search_text": string | null,"sort_name": string | null,"source": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"anonymized_at"?: string | null,"archived_at"?: string | null,"assigned_to"?: string | null,"city"?: string | null,"civility"?: string | null,"company"?: string | null,"contact_preference"?: string | null,"created_at"?: string,"created_by"?: string | null,"display_name"?: never,"email"?: string | null,"first_name"?: string,"id"?: string,"last_contact_at"?: string | null,"last_name"?: string,"notes"?: string | null,"organization_id": string,"phone"?: string | null,"phone_alt"?: string | null,"phone_digits"?: never,"postal_code"?: string | null,"search_text"?: never,"sort_name"?: never,"source"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"anonymized_at"?: string | null,"archived_at"?: string | null,"assigned_to"?: string | null,"city"?: string | null,"civility"?: string | null,"company"?: string | null,"contact_preference"?: string | null,"created_at"?: string,"created_by"?: string | null,"display_name"?: never,"email"?: string | null,"first_name"?: string,"id"?: string,"last_contact_at"?: string | null,"last_name"?: string,"notes"?: string | null,"organization_id"?: string,"phone"?: string | null,"phone_alt"?: string | null,"phone_digits"?: never,"postal_code"?: string | null,"search_text"?: never,"sort_name"?: never,"source"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contacts_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "contacts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"document_requirements": {
                  Row: {
                    "category": string,"entity_type": string,"id": string,"label": string,"organization_id": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"entity_type": string,"id"?: string,"label": string,"organization_id": string,"position"?: number
                  }
                  Update: {
                    "category"?: string,"entity_type"?: string,"id"?: string,"label"?: string,"organization_id"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_requirements_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "category": string,"contact_id": string | null,"created_at": string,"id": string,"mandate_id": string | null,"mime_type": string,"name": string,"organization_id": string,"property_id": string | null,"search_text": string | null,"size_bytes": number,"storage_path": string,"transaction_id": string | null,"updated_at": string,"uploaded_by": string | null,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"contact_id"?: string | null,"created_at"?: string,"id"?: string,"mandate_id"?: string | null,"mime_type": string,"name": string,"organization_id": string,"property_id"?: string | null,"search_text"?: never,"size_bytes": number,"storage_path": string,"transaction_id"?: string | null,"updated_at"?: string,"uploaded_by"?: string | null,"visibility"?: string
                  }
                  Update: {
                    "category"?: string,"contact_id"?: string | null,"created_at"?: string,"id"?: string,"mandate_id"?: string | null,"mime_type"?: string,"name"?: string,"organization_id"?: string,"property_id"?: string | null,"search_text"?: never,"size_bytes"?: number,"storage_path"?: string,"transaction_id"?: string | null,"updated_at"?: string,"uploaded_by"?: string | null,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "documents_mandate_id_organization_id_fkey"
      columns: ["mandate_id","organization_id"]
isOneToOne: false
      referencedRelation: "mandates"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "documents_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "documents_transaction_id_organization_id_fkey"
      columns: ["transaction_id","organization_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"estimations": {
                  Row: {
                    "assigned_to": string | null,"comparables": NonNullable<Json>,"created_at": string,"created_by": string | null,"id": string,"notes": string | null,"organization_id": string,"price_advised": number | null,"price_high": number | null,"price_low": number | null,"property_id": string,"status": string,"strengths": string | null,"updated_at": string,"validated_at": string | null,"validated_by": string | null,"weaknesses": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"comparables"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"organization_id": string,"price_advised"?: number | null,"price_high"?: number | null,"price_low"?: number | null,"property_id": string,"status"?: string,"strengths"?: string | null,"updated_at"?: string,"validated_at"?: string | null,"validated_by"?: string | null,"weaknesses"?: string | null
                  }
                  Update: {
                    "assigned_to"?: string | null,"comparables"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"organization_id"?: string,"price_advised"?: number | null,"price_high"?: number | null,"price_low"?: number | null,"property_id"?: string,"status"?: string,"strengths"?: string | null,"updated_at"?: string,"validated_at"?: string | null,"validated_by"?: string | null,"weaknesses"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "estimations_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "estimations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "estimations_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"events": {
                  Row: {
                    "at": string,"event": string,"id": number,"key": string | null,"path": string | null,"place": string | null,"plan": string | null,"subject": string | null,"test": boolean,"variant": string | null,"visit": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"event": string,"id"?: never,"key"?: string | null,"path"?: string | null,"place"?: string | null,"plan"?: string | null,"subject"?: string | null,"test"?: boolean,"variant"?: string | null,"visit"?: string | null
                  }
                  Update: {
                    "at"?: string,"event"?: string,"id"?: never,"key"?: string | null,"path"?: string | null,"place"?: string | null,"plan"?: string | null,"subject"?: string | null,"test"?: boolean,"variant"?: string | null,"visit"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"organization_id": string,"revoked_at": string | null,"role": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"organization_id": string,"revoked_at"?: string | null,"role": string,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"organization_id"?: string,"revoked_at"?: string | null,"role"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"mandate_counters": {
                  Row: {
                    "last_number": number,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_number"?: number,"organization_id": string
                  }
                  Update: {
                    "last_number"?: number,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mandate_counters_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"mandates": {
                  Row: {
                    "assigned_to": string | null,"close_reason": string | null,"closed_at": string | null,"contact_id": string,"created_at": string,"created_by": string | null,"ends_at": string | null,"fee_amount": number | null,"fee_payer": string | null,"fee_percent": number | null,"id": string,"notes": string | null,"number": number | null,"off_premises": boolean,"organization_id": string,"price": number | null,"property_id": string | null,"register_snapshot": Json | null,"registered_at": string | null,"signed_at": string | null,"status": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"close_reason"?: string | null,"closed_at"?: string | null,"contact_id": string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"fee_amount"?: number | null,"fee_payer"?: string | null,"fee_percent"?: number | null,"id"?: string,"notes"?: string | null,"number"?: number | null,"off_premises"?: boolean,"organization_id": string,"price"?: number | null,"property_id"?: string | null,"register_snapshot"?: Json | null,"registered_at"?: string | null,"signed_at"?: string | null,"status"?: string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"close_reason"?: string | null,"closed_at"?: string | null,"contact_id"?: string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"fee_amount"?: number | null,"fee_payer"?: string | null,"fee_percent"?: number | null,"id"?: string,"notes"?: string | null,"number"?: number | null,"off_premises"?: boolean,"organization_id"?: string,"price"?: number | null,"property_id"?: string | null,"register_snapshot"?: Json | null,"registered_at"?: string | null,"signed_at"?: string | null,"status"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mandates_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "mandates_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "mandates_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mandates_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"marketing_contents": {
                  Row: {
                    "body": string,"created_at": string,"created_by": string | null,"id": string,"kind": string,"organization_id": string,"origin": string,"property_id": string,"status": string,"title": string | null,"updated_at": string,"validated_at": string | null,"validated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind": string,"organization_id": string,"origin"?: string,"property_id": string,"status"?: string,"title"?: string | null,"updated_at"?: string,"validated_at"?: string | null,"validated_by"?: string | null
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: string,"organization_id"?: string,"origin"?: string,"property_id"?: string,"status"?: string,"title"?: string | null,"updated_at"?: string,"validated_at"?: string | null,"validated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "marketing_contents_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"message_templates": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"name": string,"organization_id": string,"subject": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"name": string,"organization_id": string,"subject"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"name"?: string,"organization_id"?: string,"subject"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_templates_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"link": string | null,"organization_id": string,"read_at": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"link"?: string | null,"organization_id": string,"read_at"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"link"?: string | null,"organization_id"?: string,"read_at"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"objectives": {
                  Row: {
                    "id": string,"metric": string,"month": string,"organization_id": string,"target": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"metric": string,"month": string,"organization_id": string,"target": number,"user_id"?: string | null
                  }
                  Update: {
                    "id"?: string,"metric"?: string,"month"?: string,"organization_id"?: string,"target"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "objectives_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "objectives_organization_id_user_id_fkey"
      columns: ["organization_id","user_id"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    }
                  ]
                },"organization_members": {
                  Row: {
                    "created_at": string,"organization_id": string,"role": string,"team_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"organization_id": string,"role": string,"team_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"organization_id"?: string,"role"?: string,"team_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_members_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_members_team_id_organization_id_fkey"
      columns: ["team_id","organization_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "organization_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "address": string | null,"city": string | null,"created_at": string,"created_by": string | null,"email": string | null,"id": string,"is_personal": boolean,"name": string,"phone": string | null,"postal_code": string | null,"professional_card": string | null,"retention_months": number,"siret": string | null,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"id"?: string,"is_personal"?: boolean,"name": string,"phone"?: string | null,"postal_code"?: string | null,"professional_card"?: string | null,"retention_months"?: number,"siret"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"id"?: string,"is_personal"?: boolean,"name"?: string,"phone"?: string | null,"postal_code"?: string | null,"professional_card"?: string | null,"retention_months"?: number,"siret"?: string | null,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"pipeline_stages": {
                  Row: {
                    "id": string,"kind": string,"label": string,"organization_id": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind"?: string,"label": string,"organization_id": string,"position"?: number
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"label"?: string,"organization_id"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pipeline_stages_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "active_organization_id": string | null,"created_at": string,"email": string,"first_name": string,"id": string,"job_title": string | null,"last_name": string,"phone": string | null,"preferences": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_organization_id"?: string | null,"created_at"?: string,"email"?: string,"first_name"?: string,"id": string,"job_title"?: string | null,"last_name"?: string,"phone"?: string | null,"preferences"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "active_organization_id"?: string | null,"created_at"?: string,"email"?: string,"first_name"?: string,"id"?: string,"job_title"?: string | null,"last_name"?: string,"phone"?: string | null,"preferences"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_active_organization_id_fkey"
      columns: ["active_organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"properties": {
                  Row: {
                    "address": string | null,"archived_at": string | null,"assigned_to": string | null,"bathrooms": number | null,"bedrooms": number | null,"city": string,"created_at": string,"created_by": string | null,"description": string | null,"dpe": string | null,"features": (string)[],"floor": number | null,"ges": string | null,"heating": string | null,"id": string,"land_surface": number | null,"listed_at": string | null,"organization_id": string,"owner_id": string | null,"postal_code": string | null,"price": number | null,"private_notes": string | null,"reference": string,"rooms": number | null,"search_text": string | null,"status_id": string,"surface": number | null,"title": string | null,"type": string,"updated_at": string,"year_built": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"archived_at"?: string | null,"assigned_to"?: string | null,"bathrooms"?: number | null,"bedrooms"?: number | null,"city": string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"dpe"?: string | null,"features"?: (string)[],"floor"?: number | null,"ges"?: string | null,"heating"?: string | null,"id"?: string,"land_surface"?: number | null,"listed_at"?: string | null,"organization_id": string,"owner_id"?: string | null,"postal_code"?: string | null,"price"?: number | null,"private_notes"?: string | null,"reference": string,"rooms"?: number | null,"search_text"?: never,"status_id": string,"surface"?: number | null,"title"?: string | null,"type": string,"updated_at"?: string,"year_built"?: number | null
                  }
                  Update: {
                    "address"?: string | null,"archived_at"?: string | null,"assigned_to"?: string | null,"bathrooms"?: number | null,"bedrooms"?: number | null,"city"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"dpe"?: string | null,"features"?: (string)[],"floor"?: number | null,"ges"?: string | null,"heating"?: string | null,"id"?: string,"land_surface"?: number | null,"listed_at"?: string | null,"organization_id"?: string,"owner_id"?: string | null,"postal_code"?: string | null,"price"?: number | null,"private_notes"?: string | null,"reference"?: string,"rooms"?: number | null,"search_text"?: never,"status_id"?: string,"surface"?: number | null,"title"?: string | null,"type"?: string,"updated_at"?: string,"year_built"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "properties_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "properties_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "properties_owner_id_organization_id_fkey"
      columns: ["owner_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "properties_status_id_organization_id_fkey"
      columns: ["status_id","organization_id"]
isOneToOne: false
      referencedRelation: "property_statuses"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"property_photos": {
                  Row: {
                    "created_at": string,"id": string,"organization_id": string,"position": number,"property_id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"organization_id": string,"position"?: number,"property_id": string,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"organization_id"?: string,"position"?: number,"property_id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_photos_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"property_statuses": {
                  Row: {
                    "category": string,"id": string,"label": string,"organization_id": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"id"?: string,"label": string,"organization_id": string,"position"?: number
                  }
                  Update: {
                    "category"?: string,"id"?: string,"label"?: string,"organization_id"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_statuses_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"sent_emails": {
                  Row: {
                    "claimed_at": string,"key": string,"kind": string,"organization_id": string | null,"sent_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string,"key": string,"kind": string,"organization_id"?: string | null,"sent_at"?: string | null
                  }
                  Update: {
                    "claimed_at"?: string,"key"?: string,"kind"?: string,"organization_id"?: string | null,"sent_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sent_emails_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"stripe_events": {
                  Row: {
                    "id": string,"processed_at": string | null,"received_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"processed_at"?: string | null,"received_at"?: string,"type": string
                  }
                  Update: {
                    "id"?: string,"processed_at"?: string | null,"received_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "access_until": string | null,"amount_cents": number | null,"cancel_at": string | null,"canceled_at": string | null,"created_at": string,"ended_at": string | null,"livemode": boolean | null,"next_plan": string | null,"offered": boolean,"organization_id": string,"period_end": string | null,"period_start": string | null,"plan": string | null,"status": string | null,"stripe_customer_id": string | null,"stripe_subscription_id": string | null,"synced_at": string | null,"trial_end": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_until"?: string | null,"amount_cents"?: number | null,"cancel_at"?: string | null,"canceled_at"?: string | null,"created_at"?: string,"ended_at"?: string | null,"livemode"?: boolean | null,"next_plan"?: string | null,"offered"?: boolean,"organization_id": string,"period_end"?: string | null,"period_start"?: string | null,"plan"?: string | null,"status"?: string | null,"stripe_customer_id"?: string | null,"stripe_subscription_id"?: string | null,"synced_at"?: string | null,"trial_end"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "access_until"?: string | null,"amount_cents"?: number | null,"cancel_at"?: string | null,"canceled_at"?: string | null,"created_at"?: string,"ended_at"?: string | null,"livemode"?: boolean | null,"next_plan"?: string | null,"offered"?: boolean,"organization_id"?: string,"period_end"?: string | null,"period_start"?: string | null,"plan"?: string | null,"status"?: string | null,"stripe_customer_id"?: string | null,"stripe_subscription_id"?: string | null,"synced_at"?: string | null,"trial_end"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "assigned_to": string | null,"completed_at": string | null,"contact_id": string | null,"created_at": string,"created_by": string | null,"description": string | null,"due_date": string | null,"due_time": string | null,"id": string,"kind": string,"mandate_id": string | null,"organization_id": string,"priority": string,"priority_rank": number | null,"property_id": string | null,"status": string,"title": string,"transaction_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"completed_at"?: string | null,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"due_time"?: string | null,"id"?: string,"kind"?: string,"mandate_id"?: string | null,"organization_id": string,"priority"?: string,"priority_rank"?: never,"property_id"?: string | null,"status"?: string,"title": string,"transaction_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"completed_at"?: string | null,"contact_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"due_time"?: string | null,"id"?: string,"kind"?: string,"mandate_id"?: string | null,"organization_id"?: string,"priority"?: string,"priority_rank"?: never,"property_id"?: string | null,"status"?: string,"title"?: string,"transaction_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "tasks_mandate_id_organization_id_fkey"
      columns: ["mandate_id","organization_id"]
isOneToOne: false
      referencedRelation: "mandates"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "tasks_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "tasks_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tasks_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "tasks_transaction_id_organization_id_fkey"
      columns: ["transaction_id","organization_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"teams": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"organization_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"transaction_parties": {
                  Row: {
                    "contact_id": string,"organization_id": string,"role": string,"transaction_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_id": string,"organization_id": string,"role": string,"transaction_id": string
                  }
                  Update: {
                    "contact_id"?: string,"organization_id"?: string,"role"?: string,"transaction_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transaction_parties_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "transaction_parties_transaction_id_organization_id_fkey"
      columns: ["transaction_id","organization_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "assigned_to": string | null,"closed_at": string | null,"compromis_date": string | null,"created_at": string,"created_by": string | null,"deed_date": string | null,"fee_amount": number | null,"id": string,"loan_deadline": string | null,"lost_reason": string | null,"mandate_id": string | null,"notes": string | null,"offer_amount": number | null,"offer_date": string | null,"organization_id": string,"position": number,"price": number | null,"property_id": string | null,"stage_changed_at": string,"stage_id": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"closed_at"?: string | null,"compromis_date"?: string | null,"created_at"?: string,"created_by"?: string | null,"deed_date"?: string | null,"fee_amount"?: number | null,"id"?: string,"loan_deadline"?: string | null,"lost_reason"?: string | null,"mandate_id"?: string | null,"notes"?: string | null,"offer_amount"?: number | null,"offer_date"?: string | null,"organization_id": string,"position"?: number,"price"?: number | null,"property_id"?: string | null,"stage_changed_at"?: string,"stage_id": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"closed_at"?: string | null,"compromis_date"?: string | null,"created_at"?: string,"created_by"?: string | null,"deed_date"?: string | null,"fee_amount"?: number | null,"id"?: string,"loan_deadline"?: string | null,"lost_reason"?: string | null,"mandate_id"?: string | null,"notes"?: string | null,"offer_amount"?: number | null,"offer_date"?: string | null,"organization_id"?: string,"position"?: number,"price"?: number | null,"property_id"?: string | null,"stage_changed_at"?: string,"stage_id"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_mandate_id_organization_id_fkey"
      columns: ["mandate_id","organization_id"]
isOneToOne: false
      referencedRelation: "mandates"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "transactions_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "transactions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transactions_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "transactions_stage_id_organization_id_fkey"
      columns: ["stage_id","organization_id"]
isOneToOne: false
      referencedRelation: "pipeline_stages"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"trial_uses": {
                  Row: {
                    "organization_id": string,"started_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "organization_id": string,"started_at"?: string,"user_id": string
                  }
                  Update: {
                    "organization_id"?: string,"started_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"visit_reports": {
                  Row: {
                    "comments": string | null,"created_at": string,"created_by": string | null,"id": string,"interest": string | null,"negatives": (string)[],"next_action": string | null,"organization_id": string,"positives": (string)[],"questions": string | null,"source": string,"updated_at": string,"visit_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comments"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"interest"?: string | null,"negatives"?: (string)[],"next_action"?: string | null,"organization_id": string,"positives"?: (string)[],"questions"?: string | null,"source"?: string,"updated_at"?: string,"visit_id": string
                  }
                  Update: {
                    "comments"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"interest"?: string | null,"negatives"?: (string)[],"next_action"?: string | null,"organization_id"?: string,"positives"?: (string)[],"questions"?: string | null,"source"?: string,"updated_at"?: string,"visit_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visit_reports_visit_id_organization_id_fkey"
      columns: ["visit_id","organization_id"]
isOneToOne: true
      referencedRelation: "visits"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                },"visits": {
                  Row: {
                    "appointment_id": string,"assigned_to": string | null,"contact_id": string | null,"created_at": string,"ended_at": string | null,"id": string,"organization_id": string,"property_id": string | null,"scheduled_at": string,"started_at": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appointment_id": string,"assigned_to"?: string | null,"contact_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"id"?: string,"organization_id": string,"property_id"?: string | null,"scheduled_at": string,"started_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "appointment_id"?: string,"assigned_to"?: string | null,"contact_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"id"?: string,"organization_id"?: string,"property_id"?: string | null,"scheduled_at"?: string,"started_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "visits_appointment_id_organization_id_fkey"
      columns: ["appointment_id","organization_id"]
isOneToOne: true
      referencedRelation: "appointments"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "visits_contact_id_organization_id_fkey"
      columns: ["contact_id","organization_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id","organization_id"]
    },{
      foreignKeyName: "visits_organization_id_assigned_to_fkey"
      columns: ["organization_id","assigned_to"]
isOneToOne: false
      referencedRelation: "organization_members"
      referencedColumns: ["organization_id","user_id"]
    },{
      foreignKeyName: "visits_property_id_organization_id_fkey"
      columns: ["property_id","organization_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","organization_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"appointment_conflicts":
{ Args: { "p_end": string,"p_exclude"?: string,"p_org": string,"p_start": string,"p_user": string }; Returns: {
              "ends_at": string,"id": string,"starts_at": string,"title": string
            }[]
                           },
"claim_email":
{ Args: { "p_key": string,"p_kind": string,"p_org": string }; Returns: boolean
                           },
"claim_stripe_event":
{ Args: { "p_id": string,"p_type": string }; Returns: boolean
                           },
"create_organization":
{ Args: { "p_name": string }; Returns: string
                           },
"delete_organization":
{ Args: { "p_org": string }; Returns: undefined
                           },
"erase_contact":
{ Args: { "p_contact": string }; Returns: string
                           },
"find_duplicate_contacts":
{ Args: { "p_email": string,"p_exclude"?: string,"p_first": string,"p_last": string,"p_org": string,"p_phone": string }; Returns: {
              "city": string,"display_name": string,"email": string,"id": string,"phone": string,"reason": string
            }[]
                           },
"get_alerts":
{ Args: { "p_org": string,"p_user"?: string }; Returns: {
              "alert_key": string,"contact_id": string,"link": string,"mandate_id": string,"priority": number,"property_id": string,"reason": string,"rule": string,"since": string,"task_id": string,"title": string,"transaction_id": string,"visit_id": string
            }[]
                           },
"global_search":
{ Args: { "p_limit"?: number,"p_org": string,"p_query": string }; Returns: {
              "category": string,"id": string,"link": string,"rank": number,"subtitle": string,"title": string
            }[]
                           },
"invitation_preview":
{ Args: { "p_token": string }; Returns: {
              "email": string,"organization_name": string,"role": string,"state": string
            }[]
                           },
"log_export":
{ Args: { "p_count": number,"p_org": string,"p_what": string }; Returns: undefined
                           },
"match_buyers":
{ Args: { "p_contact"?: string,"p_min"?: number,"p_org": string,"p_property"?: string }; Returns: {
              "city": string,"contact_id": string,"contact_name": string,"listed_at": string,"price": number,"property_id": string,"property_title": string,"reasons": Json,"score": number
            }[]
                           },
"measure_summary":
{ Args: { "p_experiment_since"?: string,"p_since": string,"p_test"?: boolean }; Returns: Json
                           },
"missing_documents":
{ Args: { "p_mandate"?: string,"p_org": string,"p_transaction"?: string }; Returns: {
              "category": string,"entity_id": string,"entity_type": string,"label": string
            }[]
                           },
"next_property_reference":
{ Args: { "p_org": string }; Returns: string
                           },
"org_stats":
{ Args: { "p_from": string,"p_org": string,"p_to": string,"p_user"?: string }; Returns: Json
                           },
"refresh_notifications":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"reorder_photos":
{ Args: { "p_ids": (string)[],"p_property": string }; Returns: undefined
                           },
"save_contact":
{ Args: { "p_contact": Json,"p_criteria"?: Json,"p_id": string,"p_org": string,"p_roles": (string)[] }; Returns: string
                           },
"save_transaction":
{ Args: { "p_id": string,"p_org": string,"p_parties"?: Json,"p_transaction": Json }; Returns: string
                           },
"sync_subscription":
{ Args: { "p": Json,"p_org": string,"p_read_at": string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
